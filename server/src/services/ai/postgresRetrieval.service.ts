import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import {
  AiChatHistoryMessage,
  AiContextRecord,
  AiRetrievalProvider,
  AiRetrievalResult,
  ExtractedQueryParameters,
} from "../../types/ai.types.js";
import { computeAccurateElectionHistory } from "../../utils/contestMetrics.js";
import { appCache } from "../../utils/cache.js";
import { detectIntentAndExtractParams } from "./intentDetector.js";

interface MetadataCache {
  expiresAt: number;
  states: string[];
  parties: string[];
}

interface QueryCacheEntry {
  expiresAt: number;
  result: AiRetrievalResult;
}

const METADATA_TTL_MS = 5 * 60 * 1000; // 5 minutes
const QUERY_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes
const MAX_QUERY_CACHE_SIZE = 200;

export class PostgresRetrievalService implements AiRetrievalProvider {
  private metadataCache: MetadataCache | null = null;
  private queryCache = new Map<string, QueryCacheEntry>();
  private hasProfessionColCache: { checkedAt: number; exists: boolean } | null = null;

  /**
   * Loads State names and Party abbreviations/names into a short-lived cache
   * so entity detection avoids hitting Postgres on every user message.
   */
  private async getCatalogMetadata(): Promise<{ states: string[]; parties: string[] }> {
    const now = Date.now();
    if (this.metadataCache && this.metadataCache.expiresAt > now) {
      return {
        states: this.metadataCache.states,
        parties: this.metadataCache.parties,
      };
    }

    try {
      const [stateRows, partyRows] = await Promise.all([
        prisma.state.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
        prisma.party.findMany({
          select: { abbreviation: true, name: true },
          take: 600,
        }),
      ]);

      const states = stateRows.map((s) => s.name).filter(Boolean);
      const partySet = new Set<string>();
      for (const p of partyRows) {
        if (p.abbreviation && p.abbreviation.length >= 2) partySet.add(p.abbreviation);
        if (p.name && p.name.length >= 3 && p.name.toUpperCase() !== p.abbreviation) {
          partySet.add(p.name);
        }
      }
      const parties = Array.from(partySet);

      this.metadataCache = {
        expiresAt: now + METADATA_TTL_MS,
        states,
        parties,
      };
      return { states, parties };
    } catch {
      return { states: [], parties: [] };
    }
  }

  private async hasProfessionColumn(): Promise<boolean> {
    const now = Date.now();
    if (this.hasProfessionColCache && now - this.hasProfessionColCache.checkedAt < 60 * 60 * 1000) {
      return this.hasProfessionColCache.exists;
    }
    try {
      const rows = await prisma.$queryRaw<Array<{ column_name: string }>>`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND LOWER(table_name) = 'candidate'
          AND LOWER(column_name) = 'profession'
        LIMIT 1
      `;
      const exists = rows.length > 0;
      this.hasProfessionColCache = { checkedAt: now, exists };
      return exists;
    } catch {
      return false;
    }
  }

  private getCachedQuery(key: string): AiRetrievalResult | null {
    const entry = this.queryCache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.queryCache.delete(key);
      return null;
    }
    return { ...entry.result, cacheHit: true };
  }

  private setCachedQuery(key: string, result: AiRetrievalResult): void {
    if (this.queryCache.size >= MAX_QUERY_CACHE_SIZE) {
      const oldestKey = this.queryCache.keys().next().value;
      if (oldestKey !== undefined) this.queryCache.delete(oldestKey);
    }
    this.queryCache.set(key, {
      expiresAt: Date.now() + QUERY_CACHE_TTL_MS,
      result,
    });
  }

  public async retrieveContext(
    query: string,
    history: AiChatHistoryMessage[]
  ): Promise<AiContextRecord[]> {
    const structured = await this.retrieveStructured(query, history);
    return structured.records;
  }

  public async retrieveStructured(
    query: string,
    history: AiChatHistoryMessage[] = []
  ): Promise<AiRetrievalResult> {
    const { states, parties } = await this.getCatalogMetadata();
    const detection = detectIntentAndExtractParams(query, history, states, parties);

    if (!detection.requiresDatabase) {
      return {
        requiresDatabase: false,
        intent: detection.intent,
        found: false,
        records: [],
      };
    }

    const cacheKey = JSON.stringify({
      intent: detection.intent,
      params: detection.params,
    });
    const cached = this.getCachedQuery(cacheKey);
    if (cached) return cached;

    let result: AiRetrievalResult;

    switch (detection.intent) {
      case "COMPARE_CANDIDATES":
        result = await this.handleCompareCandidates(detection.params);
        break;
      case "CONSTITUENCY_RESULTS":
        result = await this.handleConstituencyResults(detection.params);
        break;
      case "ANALYTICS_RANKING":
        result = await this.handleAnalyticsRanking(detection.params);
        break;
      case "FILTERED_CANDIDATES":
        result = await this.handleFilteredCandidates(detection.params);
        break;
      case "CANDIDATE_PROFILE":
        result = await this.handleCandidateProfile(detection.params);
        break;
      case "PARTY_OVERVIEW":
        result = await this.handlePartyOverview(detection.params);
        break;
      case "STATE_OVERVIEW":
        result = await this.handleStateOverview(detection.params);
        break;
      default:
        result = {
          requiresDatabase: false,
          intent: "GENERAL_CONCEPT",
          found: false,
          records: [],
        };
    }

    this.setCachedQuery(cacheKey, result);
    return result;
  }

  private async fetchEnrichedCandidateRecord(nameQuery: string, params: ExtractedQueryParameters) {
    const clean = nameQuery.trim();
    const tokens = clean.toLowerCase().split(/\s+/).filter(Boolean);

    const where: Prisma.CandidateWhereInput = {
      AND: [
        tokens.length > 1
          ? {
              AND: tokens.map((t) => ({
                OR: [
                  { name: { contains: t, mode: "insensitive" } },
                  { normalizedName: { contains: t, mode: "insensitive" } },
                ],
              })),
            }
          : {
              OR: [
                { name: { contains: clean, mode: "insensitive" } },
                { normalizedName: { contains: clean.toLowerCase(), mode: "insensitive" } },
              ],
            },
        ...(params.state
          ? [{ state: { name: { equals: params.state, mode: "insensitive" as const } } }]
          : []),
      ],
    };

    const candidate = await prisma.candidate.findFirst({
      where,
      include: {
        state: { select: { name: true } },
        currentParty: { select: { abbreviation: true, name: true } },
        electionResults: {
          orderBy: [{ election: { year: "desc" } }, { createdAt: "desc" }],
          include: {
            election: { select: { year: true, type: true } },
            constituency: { select: { name: true, level: true } },
            party: { select: { abbreviation: true, name: true } },
          },
        },
      },
    });

    if (!candidate) return null;

    const latest = candidate.electionResults[0];
    const partyShort =
      candidate.currentParty?.abbreviation || latest?.party?.abbreviation || "IND";
    const partyName = candidate.currentParty?.name || latest?.party?.name || partyShort;
    const constituency = latest?.constituency?.name || "Unknown Constituency";
    const state = candidate.state?.name || "Unknown State";

    const history = await computeAccurateElectionHistory(
      candidate.electionResults,
      constituency,
      partyShort
    );
    const totalVotes = history.reduce((acc, h) => acc + h.votes, 0);
    const wins = history.filter((h) => h.result === "Won").length;

    return {
      entityType: "Candidate" as const,
      title: `${candidate.name} (${partyShort})`,
      summary: [
        `Name: ${candidate.name}`,
        `Party: ${partyName} (${partyShort})`,
        `State: ${state}`,
        `Primary Constituency: ${constituency}`,
        `Gender: ${candidate.gender || "Not Disclosed in DB"}`,
        `Education: ${candidate.education || "Not Disclosed in DB"}`,
        `Declared Total Assets: ${
          candidate.totalAssets !== null
            ? Number(candidate.totalAssets).toLocaleString()
            : "Not Disclosed in DB"
        }`,
        `Declared Liabilities: ${
          candidate.liabilities !== null
            ? Number(candidate.liabilities).toLocaleString()
            : "Not Disclosed in DB"
        }`,
        `Criminal Cases: ${candidate.criminalCases}`,
        `Elections Contested: ${history.length} (${wins} won, total votes: ${totalVotes.toLocaleString()})`,
        `Election History: ${
          history.length > 0
            ? history
                .slice(0, 6)
                .map(
                  (h) =>
                    `${h.year} (${h.constituency}, ${h.party}): ${h.result}, ${h.votes.toLocaleString()} votes (${h.voteSharePct}%, margin ${h.marginPct >= 0 ? "+" : ""}${h.marginPct}%)`
                )
                .join(" | ")
            : "No election results recorded"
        }`,
      ].join("; "),
      source: "VoteWise AI Database (Candidate & ElectionResult)",
    } satisfies AiContextRecord;
  }

  private async handleCompareCandidates(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const [nameA, nameB] = params.candidateNames;
    if (!nameA || !nameB) {
      return {
        requiresDatabase: true,
        intent: "COMPARE_CANDIDATES",
        found: false,
        records: [],
        unavailableReason:
          "Please specify two candidate names from the database to compare (for example: 'Compare Narendra Modi and Rahul Gandhi').",
      };
    }

    const [recA, recB] = await Promise.all([
      this.fetchEnrichedCandidateRecord(nameA, params),
      this.fetchEnrichedCandidateRecord(nameB, params),
    ]);

    const records = [recA, recB].filter((r): r is NonNullable<typeof r> => Boolean(r));
    if (records.length < 2) {
      const missing = [
        !recA ? `"${nameA}"` : null,
        !recB ? `"${nameB}"` : null,
      ]
        .filter(Boolean)
        .join(" and ");
      return {
        requiresDatabase: true,
        intent: "COMPARE_CANDIDATES",
        found: false,
        records,
        unavailableReason: `Candidate record(s) for ${missing} were not found in the VoteWise AI PostgreSQL database.`,
      };
    }

    return {
      requiresDatabase: true,
      intent: "COMPARE_CANDIDATES",
      found: true,
      records,
    };
  }

  private async handleCandidateProfile(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const name = params.candidateNames[0];
    if (!name) {
      return {
        requiresDatabase: true,
        intent: "CANDIDATE_PROFILE",
        found: false,
        records: [],
        unavailableReason: "No candidate name was found in your request.",
      };
    }

    const record = await this.fetchEnrichedCandidateRecord(name, params);
    if (!record) {
      // Fallback: check if the bare query matches a constituency name
      const constFallback = await this.handleConstituencyResults({
        ...params,
        constituency: name,
      });
      if (constFallback.found) {
        return constFallback;
      }

      return {
        requiresDatabase: true,
        intent: "CANDIDATE_PROFILE",
        found: false,
        records: [],
        unavailableReason: `Candidate "${name}" does not exist in the VoteWise AI database.`,
      };
    }

    return {
      requiresDatabase: true,
      intent: "CANDIDATE_PROFILE",
      found: true,
      records: [record],
    };
  }

  private async handleConstituencyResults(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const constQuery = params.constituency?.trim();
    if (!constQuery) {
      return {
        requiresDatabase: true,
        intent: "CONSTITUENCY_RESULTS",
        found: false,
        records: [],
        unavailableReason: "No constituency name was specified.",
      };
    }

    const constituencies = await prisma.constituency.findMany({
      where: {
        name: { contains: constQuery, mode: "insensitive" },
        ...(params.state
          ? { state: { name: { equals: params.state, mode: "insensitive" } } }
          : {}),
      },
      include: {
        state: { select: { name: true } },
      },
      take: 3,
      orderBy: { name: "asc" },
    });

    if (constituencies.length === 0) {
      return {
        requiresDatabase: true,
        intent: "CONSTITUENCY_RESULTS",
        found: false,
        records: [],
        unavailableReason: `Constituency "${constQuery}" does not exist in the VoteWise AI database.`,
      };
    }

    const records: AiContextRecord[] = [];

    for (const con of constituencies) {
      const results = await prisma.electionResult.findMany({
        where: {
          constituencyId: con.id,
          ...(params.year ? { election: { year: params.year } } : {}),
        },
        include: {
          election: { select: { year: true, type: true } },
          candidate: { select: { name: true, education: true, criminalCases: true } },
          party: { select: { abbreviation: true, name: true } },
        },
        orderBy: [{ election: { year: "desc" } }, { votes: "desc" }],
        take: 15,
      });

      if (results.length === 0) continue;

      const latestYear = results[0].election.year;
      const latestContest = results.filter((r) => r.election.year === latestYear);
      const totalVotesLatest = latestContest.reduce((acc, r) => acc + (r.votes || 0), 0);

      const summaryLines = latestContest.slice(0, 6).map((r, idx) => {
        const share =
          r.voteSharePct ?? (totalVotesLatest > 0 ? (r.votes / totalVotesLatest) * 100 : 0);
        const status =
          r.position === 1 || r.resultStatus === "highest_votes" || idx === 0
            ? "Winner"
            : `Rank #${r.position || idx + 1}`;
        return `${status}: ${r.candidate.name} (${r.party.abbreviation}) — ${Math.round(
          r.votes
        ).toLocaleString()} votes (${share.toFixed(1)}%)`;
      });

      records.push({
        entityType: "Constituency",
        title: `${con.name} (${con.level}, ${con.state.name}) — Election Year ${latestYear}`,
        summary: `Total Contestants Sampled (${latestYear}): ${latestContest.length}; Total Polled Votes (sampled): ${Math.round(
          totalVotesLatest
        ).toLocaleString()}; Top Results: ${summaryLines.join(" | ")}`,
        source: "VoteWise AI Database (Constituency & ElectionResult)",
      });
    }

    if (records.length === 0) {
      return {
        requiresDatabase: true,
        intent: "CONSTITUENCY_RESULTS",
        found: false,
        records: [],
        unavailableReason: `No election results were found for constituency "${constQuery}"${
          params.year ? ` in ${params.year}` : ""
        }.`,
      };
    }

    return {
      requiresDatabase: true,
      intent: "CONSTITUENCY_RESULTS",
      found: true,
      records,
    };
  }

  private async handleFilteredCandidates(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const conditions: Prisma.CandidateWhereInput[] = [];

    if (params.state) {
      conditions.push({
        OR: [
          { state: { name: { equals: params.state, mode: "insensitive" } } },
          {
            electionResults: {
              some: {
                constituency: { state: { name: { equals: params.state, mode: "insensitive" } } },
              },
            },
          },
        ],
      });
    }

    if (params.party) {
      conditions.push({
        OR: [
          { currentParty: { abbreviation: { equals: params.party, mode: "insensitive" } } },
          { currentParty: { name: { contains: params.party, mode: "insensitive" } } },
          {
            electionResults: {
              some: {
                party: {
                  OR: [
                    { abbreviation: { equals: params.party, mode: "insensitive" } },
                    { name: { contains: params.party, mode: "insensitive" } },
                  ],
                },
              },
            },
          },
        ],
      });
    }

    if (params.constituency) {
      conditions.push({
        electionResults: {
          some: {
            constituency: { name: { contains: params.constituency, mode: "insensitive" } },
            ...(params.year ? { election: { year: params.year } } : {}),
          },
        },
      });
    } else if (params.year) {
      conditions.push({
        electionResults: {
          some: { election: { year: params.year } },
        },
      });
    }

    if (params.education) {
      conditions.push({
        education: { contains: params.education, mode: "insensitive" },
      });
    }

    if (params.gender) {
      conditions.push({
        gender: {
          in:
            params.gender === "Female"
              ? ["Female", "F", "FEMALE", "Woman", "female"]
              : ["Male", "M", "MALE", "male"],
        },
      });
    }

    if (params.cleanRecordOnly) {
      conditions.push({ criminalCases: 0 });
    }

    if (params.winningOnly) {
      conditions.push({
        electionResults: {
          some: {
            OR: [{ position: 1 }, { resultStatus: "highest_votes" }],
          },
        },
      });
    }

    if (params.profession) {
      const hasProf = await this.hasProfessionColumn();
      if (hasProf) {
        const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
          `SELECT id FROM "Candidate" WHERE LOWER(TRIM(profession)) = LOWER(TRIM($1)) LIMIT 200`,
          params.profession
        );
        conditions.push({ id: { in: rows.map((r) => r.id) } });
      } else {
        conditions.push({
          aiSummary: { contains: params.profession, mode: "insensitive" },
        });
      }
    }

    const where: Prisma.CandidateWhereInput =
      conditions.length > 0 ? { AND: conditions } : {};

    const [totalMatched, candidates] = await Promise.all([
      prisma.candidate.count({ where }),
      prisma.candidate.findMany({
        where,
        take: 10,
        orderBy: { name: "asc" },
        include: {
          state: { select: { name: true } },
          currentParty: { select: { abbreviation: true, name: true } },
          electionResults: {
            take: 3,
            orderBy: { createdAt: "desc" },
            include: {
              election: { select: { year: true } },
              constituency: { select: { name: true } },
              party: { select: { abbreviation: true } },
            },
          },
        },
      }),
    ]);

    if (totalMatched === 0 || candidates.length === 0) {
      const activeList = [
        params.party && `Party="${params.party}"`,
        params.constituency && `Constituency="${params.constituency}"`,
        params.state && `State="${params.state}"`,
        params.education && `Education="${params.education}"`,
        params.profession && `Profession="${params.profession}"`,
        params.gender && `Gender="${params.gender}"`,
        params.year && `Year=${params.year}`,
        params.cleanRecordOnly && `CriminalCases=0`,
      ]
        .filter(Boolean)
        .join(", ");

      return {
        requiresDatabase: true,
        intent: "FILTERED_CANDIDATES",
        found: false,
        records: [],
        unavailableReason: `No candidates in the VoteWise AI PostgreSQL database match all selected criteria (${activeList || "requested filters"}). Note: Optional Form-26/MyNeta fields such as gender, education, profession, or assets may not be populated for all TCPD-imported rows.`,
      };
    }

    const records: AiContextRecord[] = [
      {
        entityType: "Analytics",
        title: `Filtered Candidate Count: ${totalMatched.toLocaleString()}`,
        summary: `Total matching candidates in PostgreSQL: ${totalMatched.toLocaleString()} (showing top ${candidates.length} records).`,
        source: "VoteWise AI Database (Candidate)",
      },
      ...candidates.map((c) => {
        const er = c.electionResults[0];
        return {
          entityType: "Candidate" as const,
          title: `${c.name} (${c.currentParty?.abbreviation || er?.party?.abbreviation || "IND"})`,
          summary: `State: ${c.state?.name || "N/A"}; Constituency: ${
            er?.constituency?.name || "N/A"
          }; Year: ${er?.election?.year || "N/A"}; Votes: ${Math.round(
            er?.votes || 0
          ).toLocaleString()}; Result: ${
            er?.position === 1 || er?.resultStatus === "highest_votes"
              ? "Won"
              : "Contested"
          }; Criminal Cases: ${c.criminalCases}; Education: ${
            c.education || "Not Disclosed"
          }; Assets: ${
            c.totalAssets !== null ? Number(c.totalAssets).toLocaleString() : "Not Disclosed"
          }`,
          source: "VoteWise AI Database (Candidate & ElectionResult)",
        };
      }),
    ];

    return {
      requiresDatabase: true,
      intent: "FILTERED_CANDIDATES",
      found: true,
      records,
    };
  }

  private async handleAnalyticsRanking(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const metric = params.sortMetric;

    // 1. Closest Election Margin across all constituencies
    if (metric === "closest_margin") {
      const closestRows = await prisma.$queryRaw<
        Array<{
          year: number;
          constituency_name: string;
          state_name: string;
          winner_name: string;
          winner_party: string;
          winner_votes: number;
          runnerup_name: string;
          runnerup_party: string;
          runnerup_votes: number;
          margin: number;
        }>
      >`
        WITH ranked AS (
          SELECT
            er."electionId",
            er."constituencyId",
            er."candidateId",
            er."partyId",
            er.votes,
            ROW_NUMBER() OVER (
              PARTITION BY er."electionId", er."constituencyId"
              ORDER BY er.votes DESC
            ) AS rn
          FROM "ElectionResult" er
          WHERE er.votes > 0
        )
        SELECT
          e.year,
          con.name AS constituency_name,
          st.name AS state_name,
          c1.name AS winner_name,
          p1.abbreviation AS winner_party,
          r1.votes AS winner_votes,
          c2.name AS runnerup_name,
          p2.abbreviation AS runnerup_party,
          r2.votes AS runnerup_votes,
          (r1.votes - r2.votes) AS margin
        FROM ranked r1
        JOIN ranked r2
          ON r1."electionId" = r2."electionId"
          AND r1."constituencyId" = r2."constituencyId"
          AND r1.rn = 1
          AND r2.rn = 2
        JOIN "Election" e ON e.id = r1."electionId"
        JOIN "Constituency" con ON con.id = r1."constituencyId"
        JOIN "State" st ON st.id = con."stateId"
        JOIN "Candidate" c1 ON c1.id = r1."candidateId"
        JOIN "Party" p1 ON p1.id = r1."partyId"
        JOIN "Candidate" c2 ON c2.id = r2."candidateId"
        JOIN "Party" p2 ON p2.id = r2."partyId"
        WHERE r1.votes >= r2.votes
        ORDER BY margin ASC, r1.votes DESC
        LIMIT 5
      `;

      if (closestRows.length === 0) {
        return {
          requiresDatabase: true,
          intent: "ANALYTICS_RANKING",
          found: false,
          records: [],
          unavailableReason: "No multi-candidate vote margin data is available in the database.",
        };
      }

      return {
        requiresDatabase: true,
        intent: "ANALYTICS_RANKING",
        found: true,
        records: closestRows.map((row, idx) => ({
          entityType: "Analytics",
          title: `#${idx + 1} Closest Margin: ${row.constituency_name}, ${row.state_name} (${row.year})`,
          summary: `Margin: ${Math.round(row.margin).toLocaleString()} votes | Winner: ${row.winner_name} (${row.winner_party}) with ${Math.round(row.winner_votes).toLocaleString()} votes | Runner-up: ${row.runnerup_name} (${row.runnerup_party}) with ${Math.round(row.runnerup_votes).toLocaleString()} votes`,
          source: "VoteWise AI Database (ElectionResult)",
        })),
      };
    }

    // 2. Which party won most seats
    if (metric === "most_seats") {
      const grouped = await prisma.electionResult.groupBy({
        by: ["partyId"],
        where: {
          OR: [{ position: 1 }, { resultStatus: "highest_votes" }],
          ...(params.state
            ? { constituency: { state: { name: { equals: params.state, mode: "insensitive" } } } }
            : {}),
          ...(params.year ? { election: { year: params.year } } : {}),
        },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 8,
      });

      if (grouped.length === 0) {
        return {
          requiresDatabase: true,
          intent: "ANALYTICS_RANKING",
          found: false,
          records: [],
          unavailableReason: "No winning seat records matched your criteria in the database.",
        };
      }

      const parties = await prisma.party.findMany({
        where: { id: { in: grouped.map((g) => g.partyId) } },
        select: { id: true, abbreviation: true, name: true },
      });
      const partyMap = new Map(parties.map((p) => [p.id, p]));

      return {
        requiresDatabase: true,
        intent: "ANALYTICS_RANKING",
        found: true,
        records: grouped.map((g, idx) => {
          const p = partyMap.get(g.partyId);
          return {
            entityType: "Party",
            title: `#${idx + 1} ${p?.abbreviation || "Unknown"} (${p?.name || p?.abbreviation || "Party"})`,
            summary: `Total Seats / Wins Recorded${params.state ? ` in ${params.state}` : ""}${
              params.year ? ` (${params.year})` : ""
            }: ${g._count.id.toLocaleString()}`,
            source: "VoteWise AI Database (ElectionResult & Party)",
          };
        }),
      };
    }

    // 3. Highest / lowest assets or liabilities
    if (
      metric === "highest_assets" ||
      metric === "lowest_assets" ||
      metric === "highest_liabilities"
    ) {
      const field = metric === "highest_liabilities" ? "liabilities" : "totalAssets";
      const orderDir = metric === "lowest_assets" ? "asc" : "desc";

      const rows = await prisma.candidate.findMany({
        where: {
          [field]: { not: null },
          ...(params.state
            ? { state: { name: { equals: params.state, mode: "insensitive" } } }
            : {}),
        },
        orderBy: { [field]: orderDir },
        take: 8,
        include: {
          state: { select: { name: true } },
          currentParty: { select: { abbreviation: true } },
        },
      });

      if (rows.length === 0) {
        return {
          requiresDatabase: true,
          intent: "ANALYTICS_RANKING",
          found: false,
          records: [],
          unavailableReason:
            "Financial asset and liability disclosures (Form-26 totalAssets / liabilities) are not populated in the current VoteWise AI database yet.",
        };
      }

      return {
        requiresDatabase: true,
        intent: "ANALYTICS_RANKING",
        found: true,
        records: rows.map((c, idx) => ({
          entityType: "Candidate",
          title: `#${idx + 1} ${c.name} (${c.currentParty?.abbreviation || "IND"})`,
          summary: `State: ${c.state?.name || "N/A"}; Total Assets: ${
            c.totalAssets !== null ? Number(c.totalAssets).toLocaleString() : "N/A"
          }; Liabilities: ${
            c.liabilities !== null ? Number(c.liabilities).toLocaleString() : "N/A"
          }`,
          source: "VoteWise AI Database (Candidate)",
        })),
      };
    }

    // 4. Most votes
    if (metric === "most_votes") {
      const topVotes = await prisma.electionResult.findMany({
        where: {
          ...(params.state
            ? { constituency: { state: { name: { equals: params.state, mode: "insensitive" } } } }
            : {}),
          ...(params.year ? { election: { year: params.year } } : {}),
        },
        orderBy: { votes: "desc" },
        take: 8,
        include: {
          candidate: { select: { name: true } },
          party: { select: { abbreviation: true } },
          constituency: { select: { name: true, state: { select: { name: true } } } },
          election: { select: { year: true } },
        },
      });

      if (topVotes.length === 0) {
        return {
          requiresDatabase: true,
          intent: "ANALYTICS_RANKING",
          found: false,
          records: [],
          unavailableReason: "No vote records matched your criteria in the database.",
        };
      }

      return {
        requiresDatabase: true,
        intent: "ANALYTICS_RANKING",
        found: true,
        records: topVotes.map((er, idx) => ({
          entityType: "Election",
          title: `#${idx + 1} ${er.candidate.name} (${er.party.abbreviation})`,
          summary: `Votes: ${Math.round(er.votes).toLocaleString()} | Constituency: ${er.constituency.name}, ${er.constituency.state.name} (${er.election.year})`,
          source: "VoteWise AI Database (ElectionResult)",
        })),
      };
    }

    // 5. General DB Overview Counts (cached via appCache)
    const [totalCandidates, totalElections, totalParties, totalConstituencies, totalStates, totalResults] =
      await Promise.all([
        appCache.getOrSet("candidates:total_count", METADATA_TTL_MS, () => prisma.candidate.count()),
        appCache.getOrSet("elections:total_count", METADATA_TTL_MS, () => prisma.election.count()),
        appCache.getOrSet("parties:total_count", METADATA_TTL_MS, () => prisma.party.count()),
        appCache.getOrSet("constituencies:total_count", METADATA_TTL_MS, () => prisma.constituency.count()),
        appCache.getOrSet("states:total_count", METADATA_TTL_MS, () => prisma.state.count()),
        appCache.getOrSet("electionResults:total_count", METADATA_TTL_MS, () => prisma.electionResult.count()),
      ]);

    return {
      requiresDatabase: true,
      intent: "ANALYTICS_RANKING",
      found: true,
      records: [
        {
          entityType: "Analytics",
          title: "VoteWise AI PostgreSQL Dataset Overview",
          summary: `Total Candidates: ${totalCandidates.toLocaleString()}; Total Election Results: ${totalResults.toLocaleString()}; Total Elections: ${totalElections.toLocaleString()}; Total Political Parties: ${totalParties.toLocaleString()}; Total Constituencies: ${totalConstituencies.toLocaleString()}; Total States/UTs: ${totalStates.toLocaleString()}`,
          source: "VoteWise AI Database (Overview)",
        },
      ],
    };
  }

  private async handlePartyOverview(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const partyQuery = params.party?.trim();
    if (!partyQuery) {
      return {
        requiresDatabase: true,
        intent: "PARTY_OVERVIEW",
        found: false,
        records: [],
        unavailableReason: "No political party name or abbreviation was identified.",
      };
    }

    const party = await prisma.party.findFirst({
      where: {
        OR: [
          { abbreviation: { equals: partyQuery, mode: "insensitive" } },
          { name: { contains: partyQuery, mode: "insensitive" } },
        ],
      },
      include: {
        _count: {
          select: { candidates: true, electionResults: true },
        },
      },
    });

    if (!party) {
      return {
        requiresDatabase: true,
        intent: "PARTY_OVERVIEW",
        found: false,
        records: [],
        unavailableReason: `Political party "${partyQuery}" does not exist in the VoteWise AI database.`,
      };
    }

    const winsCount = await prisma.electionResult.count({
      where: {
        partyId: party.id,
        OR: [{ position: 1 }, { resultStatus: "highest_votes" }],
      },
    });

    const sampleWinners = await prisma.electionResult.findMany({
      where: {
        partyId: party.id,
        OR: [{ position: 1 }, { resultStatus: "highest_votes" }],
      },
      orderBy: { votes: "desc" },
      take: 5,
      include: {
        candidate: { select: { name: true } },
        constituency: { select: { name: true, state: { select: { name: true } } } },
        election: { select: { year: true } },
      },
    });

    return {
      requiresDatabase: true,
      intent: "PARTY_OVERVIEW",
      found: true,
      records: [
        {
          entityType: "Party",
          title: `${party.name || party.abbreviation} (${party.abbreviation})`,
          summary: [
            `Registered Candidates in DB: ${party._count.candidates.toLocaleString()}`,
            `Total Election Contests Recorded: ${party._count.electionResults.toLocaleString()}`,
            `Total Recorded Wins: ${winsCount.toLocaleString()}`,
            `Top Recorded Wins: ${
              sampleWinners.length > 0
                ? sampleWinners
                    .map(
                      (w) =>
                        `${w.candidate.name} (${w.constituency.name}, ${w.constituency.state.name}, ${w.election.year} — ${Math.round(
                          w.votes
                        ).toLocaleString()} votes)`
                    )
                    .join(" | ")
                : "None recorded"
            }`,
          ].join("; "),
          source: "VoteWise AI Database (Party & ElectionResult)",
        },
      ],
    };
  }

  private async handleStateOverview(
    params: ExtractedQueryParameters
  ): Promise<AiRetrievalResult> {
    const stateQuery = params.state?.trim();
    if (!stateQuery) {
      return {
        requiresDatabase: true,
        intent: "STATE_OVERVIEW",
        found: false,
        records: [],
        unavailableReason: "No state name was identified.",
      };
    }

    const state = await prisma.state.findFirst({
      where: { name: { equals: stateQuery, mode: "insensitive" } },
      include: {
        _count: { select: { candidates: true, constituencies: true, elections: true } },
      },
    });

    if (!state) {
      return {
        requiresDatabase: true,
        intent: "STATE_OVERVIEW",
        found: false,
        records: [],
        unavailableReason: `State "${stateQuery}" does not exist in the VoteWise AI database.`,
      };
    }

    const sampleCandidates = await prisma.candidate.findMany({
      where: { stateId: state.id },
      take: 8,
      orderBy: { name: "asc" },
      include: {
        currentParty: { select: { abbreviation: true } },
        electionResults: {
          take: 1,
          orderBy: { createdAt: "desc" },
          include: { constituency: { select: { name: true } }, election: { select: { year: true } } },
        },
      },
    });

    const records: AiContextRecord[] = [
      {
        entityType: "State",
        title: `${state.name} Election Overview`,
        summary: `Candidates in DB: ${state._count.candidates.toLocaleString()}; Constituencies: ${state._count.constituencies.toLocaleString()}; Elections Recorded: ${state._count.elections.toLocaleString()}`,
        source: "VoteWise AI Database (State)",
      },
      ...sampleCandidates.map((c) => {
        const er = c.electionResults[0];
        return {
          entityType: "Candidate" as const,
          title: `${c.name} (${c.currentParty?.abbreviation || "IND"})`,
          summary: `State: ${state.name}; Constituency: ${
            er?.constituency?.name || "N/A"
          }; Year: ${er?.election?.year || "N/A"}; Criminal Cases: ${c.criminalCases}`,
          source: "VoteWise AI Database (Candidate)",
        };
      }),
    ];

    return {
      requiresDatabase: true,
      intent: "STATE_OVERVIEW",
      found: true,
      records,
    };
  }
}

export const postgresRetrievalService = new PostgresRetrievalService();
