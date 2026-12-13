import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { appCache } from "../utils/cache.js";

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;

export type SearchCategory = "All" | "Candidate" | "Party" | "Constituency" | "State";

export interface DynamicSearchParams {
  query?: string;
  category?: SearchCategory;
  state?: string;
  party?: string;
  constituency?: string;
  education?: string;
  profession?: string;
  page?: number;
  limit?: number;
}

export interface FilterOptionsData {
  categories: SearchCategory[];
  states: string[];
  educations: string[];
  professions: string[];
}

/**
 * Optimal string alignment (restricted Damerau-Levenshtein) distance for typo tolerance
 * (supports insertions, deletions, substitutions, and adjacent transpositions).
 */
function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

/**
 * Computes normalized match quality score [0..1] across full string and individual words.
 */
function computeFuzzyScore(candidateText: string, rawQuery: string): number {
  const target = candidateText.toLowerCase().trim();
  const q = rawQuery.toLowerCase().trim();
  if (!target || !q) return 0;
  if (target === q) return 1;
  if (target.startsWith(q)) return 0.96;
  if (target.includes(q)) return 0.9;

  let best = 0;
  const fullDist = damerauLevenshtein(target, q);
  const fullSim = 1 - fullDist / Math.max(target.length, q.length);
  if (fullSim > best) best = fullSim;

  const targetWords = target.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  const queryWords = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

  for (const qw of queryWords) {
    for (const tw of targetWords) {
      if (tw.startsWith(qw)) {
        best = Math.max(best, 0.92);
        continue;
      }
      if (tw.includes(qw)) {
        best = Math.max(best, 0.85);
        continue;
      }
      if (Math.abs(tw.length - qw.length) <= 2) {
        const dist = damerauLevenshtein(tw, qw);
        const sim = 1 - dist / Math.max(tw.length, qw.length);
        if (sim > best) best = sim;
      }
    }
  }

  return best;
}

/**
 * Generates short 3-character probes from a typo'd search string so PostgreSQL can
 * quickly narrow down candidate rows before applying exact Damerau-Levenshtein scoring.
 */
function extractAnchorProbes(term: string): string[] {
  const cleaned = term.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
  const words = cleaned.split(/\s+/).filter((w) => w.length >= 3);
  const probes = new Set<string>();

  for (const word of words.slice(0, 3)) {
    probes.add(word.slice(0, 3));
    if (word.length >= 5) {
      probes.add(word.slice(-3));
    }
  }
  return Array.from(probes);
}

export class SearchRepository {
  private hasProfessionColCache: { checkedAt: number; exists: boolean } | null = null;

  /**
   * Checks whether an optional `profession` column exists on `Candidate` in PostgreSQL
   * so queries stay 100% compatible with the existing Prisma schema.
   */
  private async hasProfessionColumn(): Promise<boolean> {
    if (this.hasProfessionColCache !== null) {
      return this.hasProfessionColCache.exists;
    }

    return appCache.getOrSet("schema:hasProfessionCol", 60 * 60 * 1000, async () => {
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
        this.hasProfessionColCache = { checkedAt: Date.now(), exists };
        return exists;
      } catch {
        return false;
      }
    });
  }

  private async getCachedStatesList(): Promise<Array<{ id: string; name: string; code: string | null }>> {
    return appCache.getOrSet("search:statesList", 30 * 60 * 1000, () =>
      prisma.state.findMany({
        select: { id: true, name: true, code: true },
        orderBy: { name: "asc" },
      })
    );
  }

  /**
   * Fetches distinct dynamic filter options (states, educations, professions) from PostgreSQL.
   */
  async getFilterOptions(): Promise<FilterOptionsData> {
    return appCache.getOrSet("search:filterOptions", 30 * 60 * 1000, async () => {
      try {
        const hasProfession = await this.hasProfessionColumn();

        const [stateRows, educationRows, professionRows] = await Promise.all([
          this.getCachedStatesList(),
          prisma.candidate.findMany({
            where: { education: { not: null } },
            distinct: ["education"],
            select: { education: true },
            orderBy: { education: "asc" },
          }),
          hasProfession
            ? prisma.$queryRawUnsafe<Array<{ profession: string | null }>>(
                `SELECT DISTINCT TRIM(profession) AS profession
                 FROM "Candidate"
                 WHERE profession IS NOT NULL AND TRIM(profession) <> ''
                 ORDER BY 1 ASC`
              )
            : Promise.resolve([]),
        ]);

        const states = Array.from(
          new Set(
            stateRows
              .map((s) => s.name?.trim())
              .filter((v): v is string => Boolean(v))
          )
        );

        const educations = Array.from(
          new Set(
            educationRows
              .map((e) => e.education?.trim())
              .filter((v): v is string => Boolean(v))
          )
        );

        const professions = Array.from(
          new Set(
            professionRows
              .map((p) => p.profession?.trim())
              .filter((v): v is string => Boolean(v))
          )
        );

        return {
          categories: ["All", "Candidate", "Party", "Constituency", "State"],
          states,
          educations,
          professions,
        };
      } catch {
        return {
          categories: ["All", "Candidate", "Party", "Constituency", "State"],
          states: [],
          educations: [],
          professions: [],
        };
      }
    });
  }

  private async resolveStateId(stateName: string): Promise<string | null> {
    const map = await appCache.getOrSet("search:stateNameMap", 30 * 60 * 1000, async () => {
      const states = await this.getCachedStatesList();
      const entries: Array<[string, string]> = [];
      for (const s of states) {
        entries.push([s.name.trim().toLowerCase(), s.id]);
        if (s.code) entries.push([s.code.trim().toLowerCase(), s.id]);
      }
      return Object.fromEntries(entries) as Record<string, string>;
    });
    return map[stateName.trim().toLowerCase()] ?? null;
  }

  /**
   * Resolves matching State, Party, and Constituency IDs for a search term so Candidate
   * queries avoid expensive cross-table OR/EXISTS scans when no related entities match.
   */
  private async resolveTermEntityIds(term: string): Promise<{
    stateIds: string[];
    partyIds: string[];
    partyTooMany: boolean;
    constituencyIds: string[];
    constituencyTooMany: boolean;
  }> {
    const lower = term.toLowerCase();
    return appCache.getOrSet(`search:termEntities:${lower}`, 2 * 60 * 1000, async () => {
      const [statesList, partyRows, constRows] = await Promise.all([
        this.getCachedStatesList(),
        prisma.party.findMany({
          where: {
            OR: [
              { abbreviation: { contains: term, mode: "insensitive" } },
              { name: { contains: term, mode: "insensitive" } },
            ],
          },
          select: { id: true },
          take: 201,
        }),
        prisma.constituency.findMany({
          where: { name: { contains: term, mode: "insensitive" } },
          select: { id: true },
          take: 201,
        }),
      ]);

      const stateIds = statesList
        .filter((s) => s.name.toLowerCase().includes(lower))
        .map((s) => s.id);

      return {
        stateIds,
        partyIds: partyRows.slice(0, 200).map((p) => p.id),
        partyTooMany: partyRows.length > 200,
        constituencyIds: constRows.slice(0, 200).map((c) => c.id),
        constituencyTooMany: constRows.length > 200,
      };
    });
  }

  private buildNameTokenClause(term: string): Prisma.CandidateWhereInput {
    const tokens = term.toLowerCase().split(/\s+/).filter(Boolean);
    const makeSingleClause = (rawToken: string): Prisma.CandidateWhereInput => {
      const normalizedToken = rawToken
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (normalizedToken && normalizedToken === rawToken) {
        return { normalizedName: { contains: normalizedToken, mode: "insensitive" } };
      }

      return {
        OR: [
          { name: { contains: rawToken, mode: "insensitive" } },
          { normalizedName: { contains: normalizedToken || rawToken, mode: "insensitive" } },
        ],
      };
    };

    if (tokens.length > 1) {
      return { AND: tokens.map(makeSingleClause) };
    }
    return makeSingleClause(term.toLowerCase());
  }

  /**
   * Builds base Candidate structural filters (state, party, constituency, education, profession)
   * without the free-text search query.
   */
  private async buildBaseCandidateConditions(
    params: DynamicSearchParams
  ): Promise<{ conditions: Prisma.CandidateWhereInput[]; rawProfessionFilter?: string }> {
    const conditions: Prisma.CandidateWhereInput[] = [];

    const state = params.state?.trim();
    if (state) {
      const stateId = await this.resolveStateId(state);
      if (stateId) {
        conditions.push({ stateId });
      } else {
        conditions.push({ state: { name: { equals: state, mode: "insensitive" } } });
      }
    }

    const party = params.party?.trim();
    if (party) {
      conditions.push({
        OR: [
          { currentParty: { abbreviation: { equals: party, mode: "insensitive" } } },
          { currentParty: { name: { contains: party, mode: "insensitive" } } },
          {
            electionResults: {
              some: {
                party: {
                  OR: [
                    { abbreviation: { equals: party, mode: "insensitive" } },
                    { name: { contains: party, mode: "insensitive" } },
                  ],
                },
              },
            },
          },
        ],
      });
    }

    const constituency = params.constituency?.trim();
    if (constituency) {
      conditions.push({
        electionResults: {
          some: {
            constituency: {
              name: { equals: constituency, mode: "insensitive" },
            },
          },
        },
      });
    }

    const education = params.education?.trim();
    if (education) {
      conditions.push({
        education: { equals: education, mode: "insensitive" },
      });
    }

    let rawProfessionFilter: string | undefined;
    const profession = params.profession?.trim();
    if (profession) {
      const hasProfession = await this.hasProfessionColumn();
      if (hasProfession) {
        rawProfessionFilter = profession;
      } else {
        conditions.push({
          aiSummary: { contains: profession, mode: "insensitive" },
        });
      }
    }

    return { conditions, rawProfessionFilter };
  }

  /**
   * Builds universal Candidate WHERE clause across candidate name, party, constituency, and state.
   */
  private async buildCandidateWhere(
    params: DynamicSearchParams,
    preResolvedTermEntities?: Awaited<ReturnType<SearchRepository["resolveTermEntityIds"]>>
  ): Promise<{ where: Prisma.CandidateWhereInput; rawProfessionFilter?: string }> {
    const { conditions, rawProfessionFilter } = await this.buildBaseCandidateConditions(params);

    const term = params.query?.trim();
    if (term) {
      const hasExplicitStateFilter = Boolean(params.state?.trim());
      const entityMatches = preResolvedTermEntities ?? (await this.resolveTermEntityIds(term));
      const queryOrClauses: Prisma.CandidateWhereInput[] = [this.buildNameTokenClause(term)];

      if (entityMatches.partyTooMany) {
        queryOrClauses.push(
          { currentParty: { abbreviation: { contains: term, mode: "insensitive" } } },
          { currentParty: { name: { contains: term, mode: "insensitive" } } }
        );
      } else if (entityMatches.partyIds.length > 0) {
        queryOrClauses.push({ currentPartyId: { in: entityMatches.partyIds } });
      }

      if (entityMatches.constituencyTooMany) {
        queryOrClauses.push({
          electionResults: {
            some: {
              constituency: { name: { contains: term, mode: "insensitive" } },
            },
          },
        });
      } else if (entityMatches.constituencyIds.length > 0) {
        queryOrClauses.push({
          electionResults: {
            some: {
              constituencyId: { in: entityMatches.constituencyIds },
            },
          },
        });
      }

      // Avoid matching every candidate in a state when the user has already locked a State filter
      if (!hasExplicitStateFilter && entityMatches.stateIds.length > 0) {
        queryOrClauses.push({ stateId: { in: entityMatches.stateIds } });
      }

      conditions.push(
        queryOrClauses.length === 1 ? queryOrClauses[0] : { OR: queryOrClauses }
      );
    }

    return {
      where: conditions.length > 0 ? { AND: conditions } : {},
      rawProfessionFilter,
    };
  }

  /**
   * Executes dynamic server-side universal search & combinable filtering with
   * cross-entity pagination and Damerau-Levenshtein typo tolerance fallback.
   */
  async searchFiltered(params: DynamicSearchParams) {
    const cacheKey = `search:filtered:${JSON.stringify({
      q: params.query?.trim().toLowerCase() || "",
      c: params.category || "All",
      s: params.state?.trim().toLowerCase() || "",
      e: params.education?.trim().toLowerCase() || "",
      p: params.profession?.trim().toLowerCase() || "",
      pa: params.party?.trim().toLowerCase() || "",
      co: params.constituency?.trim().toLowerCase() || "",
      pg: Math.max(1, params.page || 1),
      lm: Math.min(100, Math.max(1, params.limit || 12)),
    })}`;

    return appCache.getOrSet(cacheKey, 2 * 60 * 1000, () =>
      this.executeSearchFiltered(params)
    );
  }

  private async executeSearchFiltered(params: DynamicSearchParams) {
    const category: SearchCategory = params.category || "All";
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 12));
    const offset = (page - 1) * limit;

    const term = params.query?.trim() || "";
    const state = params.state?.trim() || "";
    const education = params.education?.trim() || "";
    const profession = params.profession?.trim() || "";
    const partyFilter = params.party?.trim() || "";
    const constituencyFilter = params.constituency?.trim() || "";
    const hasDrilldownFilter = Boolean(partyFilter || constituencyFilter);
    const hasCandidateOnlyFilter = Boolean(education || profession);

    const includeCandidates = category === "All" || category === "Candidate";
    const includeParties =
      (category === "All" || category === "Party") && !hasDrilldownFilter;
    const includeConstituencies =
      (category === "All" || category === "Constituency") && !hasDrilldownFilter;
    const includeStates =
      (category === "All" || category === "State") &&
      !hasDrilldownFilter &&
      !hasCandidateOnlyFilter;

    const termMatches = term ? await this.resolveTermEntityIds(term) : undefined;

    // 1. Candidate WHERE
    const { where: candidateWhere, rawProfessionFilter } = includeCandidates
      ? await this.buildCandidateWhere(params, termMatches)
      : { where: {}, rawProfessionFilter: undefined };

    if (includeCandidates && rawProfessionFilter) {
      const matchingRows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
        `SELECT id FROM "Candidate" WHERE LOWER(TRIM(profession)) = LOWER(TRIM($1))`,
        rawProfessionFilter
      );
      const ids = matchingRows.map((r) => r.id);
      candidateWhere.AND = [
        ...(Array.isArray(candidateWhere.AND) ? candidateWhere.AND : []),
        { id: { in: ids } },
      ];
    }

    // 2. Party WHERE (supports searching party name/abbr OR related parties in a searched constituency/state)
    const partyConditions: Prisma.PartyWhereInput[] = [];
    if (term) {
      const partyQueryOr: Prisma.PartyWhereInput[] = [
        { name: { contains: term, mode: "insensitive" } },
        { abbreviation: { contains: term, mode: "insensitive" } },
      ];
      if (category === "All" && termMatches) {
        if (termMatches.constituencyTooMany) {
          partyQueryOr.push({
            electionResults: {
              some: {
                constituency: { name: { contains: term, mode: "insensitive" } },
              },
            },
          });
        } else if (termMatches.constituencyIds.length > 0) {
          partyQueryOr.push({
            electionResults: {
              some: {
                constituencyId: { in: termMatches.constituencyIds },
              },
            },
          });
        }
      }
      partyConditions.push({ OR: partyQueryOr });
    }
    if (state) {
      partyConditions.push({
        OR: [
          { candidates: { some: { state: { name: { equals: state, mode: "insensitive" } } } } },
          {
            electionResults: {
              some: { constituency: { state: { name: { equals: state, mode: "insensitive" } } } },
            },
          },
        ],
      });
    }
    if (hasCandidateOnlyFilter) {
      const { conditions: candConds } = await this.buildBaseCandidateConditions({
        state,
        education,
        profession,
      });
      partyConditions.push({
        candidates: { some: candConds.length > 0 ? { AND: candConds } : {} },
      });
    }
    const partyWhere: Prisma.PartyWhereInput =
      partyConditions.length > 0 ? { AND: partyConditions } : {};

    // 3. Constituency WHERE
    const constituencyConditions: Prisma.ConstituencyWhereInput[] = [];
    if (term) {
      constituencyConditions.push({
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          ...(category === "All"
            ? [{ state: { name: { contains: term, mode: "insensitive" as const } } }]
            : []),
        ],
      });
    }
    if (state) {
      constituencyConditions.push({
        state: { name: { equals: state, mode: "insensitive" } },
      });
    }
    if (hasCandidateOnlyFilter) {
      const { conditions: candConds } = await this.buildBaseCandidateConditions({
        state,
        education,
        profession,
      });
      constituencyConditions.push({
        electionResults: {
          some: { candidate: candConds.length > 0 ? { AND: candConds } : {} },
        },
      });
    }
    const constituencyWhere: Prisma.ConstituencyWhereInput =
      constituencyConditions.length > 0 ? { AND: constituencyConditions } : {};

    // 4. State WHERE
    const stateConditions: Prisma.StateWhereInput[] = [];
    if (term) {
      stateConditions.push({
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { code: { contains: term, mode: "insensitive" } },
        ],
      });
    }
    if (state) {
      stateConditions.push({
        name: { equals: state, mode: "insensitive" },
      });
    }
    const stateWhere: Prisma.StateWhereInput =
      stateConditions.length > 0 ? { AND: stateConditions } : {};

    try {
      const countCandidate = () =>
        Object.keys(candidateWhere).length === 0
          ? appCache.getOrSet("candidates:total_count", SEARCH_CACHE_TTL_MS, () =>
              prisma.candidate.count()
            )
          : prisma.candidate.count({ where: candidateWhere });

      const countParty = () =>
        Object.keys(partyWhere).length === 0
          ? appCache.getOrSet("parties:total_count", SEARCH_CACHE_TTL_MS, () =>
              prisma.party.count()
            )
          : prisma.party.count({ where: partyWhere });

      const countConstituency = () =>
        Object.keys(constituencyWhere).length === 0
          ? appCache.getOrSet("constituencies:total_count", SEARCH_CACHE_TTL_MS, () =>
              prisma.constituency.count()
            )
          : prisma.constituency.count({ where: constituencyWhere });

      const countState = () =>
        Object.keys(stateWhere).length === 0
          ? appCache.getOrSet("states:total_count", SEARCH_CACHE_TTL_MS, () =>
              prisma.state.count()
            )
          : prisma.state.count({ where: stateWhere });

      const [candTotal, partyTotal, constTotal, stateTotal] = await Promise.all([
        includeCandidates ? countCandidate() : Promise.resolve(0),
        includeParties ? countParty() : Promise.resolve(0),
        includeConstituencies ? countConstituency() : Promise.resolve(0),
        includeStates ? countState() : Promise.resolve(0),
      ]);

      // Typo-tolerant fallback ONLY when exact substring match yields 0 results on a >=4 char query
      if (
        term.length >= 4 &&
        candTotal + partyTotal + constTotal + stateTotal === 0 &&
        page === 1
      ) {
        return await this.searchFuzzyFallback(
          { ...params, category, limit },
          { includeCandidates, includeParties, includeConstituencies, includeStates }
        );
      }

      const totalCount = candTotal + partyTotal + constTotal + stateTotal;
      const availablePages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);

      // Slice order across unified pagination: States -> Constituencies -> Parties -> Candidates
      // when querying in "All" mode, so matching States/Constituencies/Parties surface naturally first,
      // while Candidate-heavy browsing still paginates cleanly through all candidates.
      let remaining = limit;

      const stateOffset = offset;
      const stateTake =
        includeStates && stateOffset < stateTotal
          ? Math.max(0, Math.min(remaining, stateTotal - stateOffset))
          : 0;
      remaining -= stateTake;

      const constOffset = Math.max(0, offset - stateTotal);
      const constTake =
        includeConstituencies && remaining > 0 && constOffset < constTotal
          ? Math.max(0, Math.min(remaining, constTotal - constOffset))
          : 0;
      remaining -= constTake;

      const partyOffset = Math.max(0, offset - stateTotal - constTotal);
      const partyTake =
        includeParties && remaining > 0 && partyOffset < partyTotal
          ? Math.max(0, Math.min(remaining, partyTotal - partyOffset))
          : 0;
      remaining -= partyTake;

      const candOffset = Math.max(0, offset - stateTotal - constTotal - partyTotal);
      const candTake =
        includeCandidates && remaining > 0 && candOffset < candTotal
          ? Math.max(0, Math.min(remaining, candTotal - candOffset))
          : 0;

      const [states, constituencies, parties, candidates] = await Promise.all([
        stateTake > 0
          ? prisma.state.findMany({
              where: stateWhere,
              skip: stateOffset,
              take: stateTake,
              orderBy: { name: "asc" },
              include: {
                _count: {
                  select: { candidates: true, constituencies: true, elections: true },
                },
              },
            })
          : Promise.resolve([]),
        constTake > 0
          ? prisma.constituency.findMany({
              where: constituencyWhere,
              skip: constOffset,
              take: constTake,
              orderBy: { name: "asc" },
              include: {
                state: { select: { id: true, name: true, code: true } },
                _count: { select: { electionResults: true } },
              },
            })
          : Promise.resolve([]),
        partyTake > 0
          ? prisma.party.findMany({
              where: partyWhere,
              skip: partyOffset,
              take: partyTake,
              orderBy: { abbreviation: "asc" },
              include: {
                _count: { select: { candidates: true, electionResults: true } },
              },
            })
          : Promise.resolve([]),
        candTake > 0
          ? prisma.candidate.findMany({
              where: candidateWhere,
              skip: candOffset,
              take: candTake,
              orderBy: { name: "asc" },
              select: {
                id: true,
                name: true,
                stateId: true,
                currentPartyId: true,
                education: true,
                totalAssets: true,
                liabilities: true,
                criminalCases: true,
                attendancePct: true,
                questionsAsked: true,
                debatesCount: true,
                aiSummary: true,
                state: { select: { id: true, name: true, code: true } },
                currentParty: {
                  select: { id: true, abbreviation: true, name: true, colorHex: true },
                },
                electionResults: {
                  take: 2,
                  orderBy: [{ election: { year: "desc" } }, { createdAt: "desc" }],
                  select: {
                    votes: true,
                    voteSharePct: true,
                    position: true,
                    resultStatus: true,
                    election: { select: { year: true, type: true } },
                    constituency: { select: { name: true, level: true } },
                    party: { select: { abbreviation: true, name: true } },
                  },
                },
              },
            })
          : Promise.resolve([]),
      ]);

      return {
        page,
        limit,
        totalCount,
        availablePages,
        counts: {
          candidates: candTotal,
          parties: partyTotal,
          constituencies: constTotal,
          states: stateTotal,
        },
        candidates,
        parties,
        constituencies,
        states,
      };
    } catch {
      return {
        page,
        limit,
        totalCount: 0,
        availablePages: 0,
        counts: { candidates: 0, parties: 0, constituencies: 0, states: 0 },
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
      };
    }
  }

  /**
   * Bounded server-side typo-tolerant fallback using anchor probes + Damerau-Levenshtein scoring.
   */
  private async searchFuzzyFallback(
    params: DynamicSearchParams & { category: SearchCategory; limit: number },
    flags: {
      includeCandidates: boolean;
      includeParties: boolean;
      includeConstituencies: boolean;
      includeStates: boolean;
    }
  ) {
    const term = (params.query || "").trim();
    const probes = extractAnchorProbes(term);
    if (probes.length === 0) {
      return {
        page: 1,
        limit: params.limit,
        totalCount: 0,
        availablePages: 0,
        counts: { candidates: 0, parties: 0, constituencies: 0, states: 0 },
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
      };
    }

    const { conditions: baseCandConds } = await this.buildBaseCandidateConditions(params);

    const [allStates, probeParties, probeConstituencies, probeCandidates] = await Promise.all([
      flags.includeStates
        ? prisma.state.findMany({
            ...(params.state?.trim()
              ? { where: { name: { equals: params.state.trim(), mode: "insensitive" } } }
              : {}),
            include: { _count: { select: { candidates: true, constituencies: true, elections: true } } },
          })
        : Promise.resolve([]),
      flags.includeParties
        ? prisma.party.findMany({
            where: {
              OR: probes.flatMap((p) => [
                { name: { contains: p, mode: "insensitive" } },
                { abbreviation: { contains: p, mode: "insensitive" } },
              ]),
            },
            take: 100,
            include: { _count: { select: { candidates: true, electionResults: true } } },
          })
        : Promise.resolve([]),
      flags.includeConstituencies
        ? prisma.constituency.findMany({
            where: {
              ...(params.state?.trim()
                ? { state: { name: { equals: params.state.trim(), mode: "insensitive" } } }
                : {}),
              OR: probes.map((p) => ({ name: { contains: p, mode: "insensitive" } })),
            },
            take: 120,
            include: {
              state: { select: { id: true, name: true, code: true } },
              _count: { select: { electionResults: true } },
            },
          })
        : Promise.resolve([]),
      flags.includeCandidates
        ? prisma.candidate.findMany({
            where: {
              ...(baseCandConds.length > 0 ? { AND: baseCandConds } : {}),
              OR: probes.map((p) => ({ normalizedName: { contains: p, mode: "insensitive" } })),
            },
            take: 150,
            include: {
              state: { select: { id: true, name: true, code: true } },
              currentParty: {
                select: { id: true, abbreviation: true, name: true, colorHex: true },
              },
              electionResults: {
                take: 3,
                orderBy: { createdAt: "desc" },
                include: {
                  election: { select: { year: true, type: true } },
                  constituency: { select: { name: true, level: true } },
                  party: { select: { abbreviation: true, name: true } },
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const THRESHOLD = 0.72;

    const matchedStates = allStates
      .map((s) => ({ item: s, score: computeFuzzyScore(s.name, term) }))
      .filter((x) => x.score >= THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)
      .slice(0, params.limit);

    const matchedParties = probeParties
      .map((p) => ({
        item: p,
        score: Math.max(
          computeFuzzyScore(p.abbreviation, term),
          p.name ? computeFuzzyScore(p.name, term) : 0
        ),
      }))
      .filter((x) => x.score >= THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)
      .slice(0, params.limit);

    const matchedConstituencies = probeConstituencies
      .map((c) => ({ item: c, score: computeFuzzyScore(c.name, term) }))
      .filter((x) => x.score >= THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)
      .slice(0, params.limit);

    const matchedCandidates = probeCandidates
      .map((c) => ({ item: c, score: computeFuzzyScore(c.name, term) }))
      .filter((x) => x.score >= THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)
      .slice(0, params.limit);

    const totalCount =
      matchedStates.length +
      matchedConstituencies.length +
      matchedParties.length +
      matchedCandidates.length;

    return {
      page: 1,
      limit: params.limit,
      totalCount,
      availablePages: totalCount > 0 ? 1 : 0,
      counts: {
        candidates: matchedCandidates.length,
        parties: matchedParties.length,
        constituencies: matchedConstituencies.length,
        states: matchedStates.length,
      },
      candidates: matchedCandidates,
      parties: matchedParties,
      constituencies: matchedConstituencies,
      states: matchedStates,
    };
  }

  async searchAll(query: string, limit: number = 8, state?: string, education?: string, profession?: string) {
    const trimmed = query?.trim() || "";
    const trimmedState = state?.trim() || "";
    const trimmedEdu = education?.trim() || "";
    const trimmedProf = profession?.trim() || "";

    if (!trimmed && !trimmedState && !trimmedEdu && !trimmedProf) {
      return {
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
      };
    }

    // When a State / Education / Profession filter is applied, suggestions return Candidates matching that filter
    if (trimmedState || trimmedEdu || trimmedProf) {
      const candRes = await this.searchFiltered({
        query: trimmed,
        category: "Candidate",
        state: trimmedState,
        education: trimmedEdu,
        profession: trimmedProf,
        page: 1,
        limit,
      });

      return {
        candidates: candRes.candidates,
        parties: [],
        constituencies: [],
        states: [],
      };
    }

    // Universal autocomplete without state lock: fetch lightweight slices without count(*) overhead
    const sugCacheKey = `search:all:${trimmed.toLowerCase()}:${limit}`;
    return appCache.getOrSet(sugCacheKey, 2 * 60 * 1000, async () => {
      const termMatches = await this.resolveTermEntityIds(trimmed);
      const candWhereOr: Prisma.CandidateWhereInput[] = [this.buildNameTokenClause(trimmed)];
      if (termMatches.partyTooMany) {
        candWhereOr.push({ currentParty: { abbreviation: { contains: trimmed, mode: "insensitive" } } });
      } else if (termMatches.partyIds.length > 0) {
        candWhereOr.push({ currentPartyId: { in: termMatches.partyIds } });
      }

      const [candidates, parties, constituencies, states] = await Promise.all([
        prisma.candidate.findMany({
          where: candWhereOr.length === 1 ? candWhereOr[0] : { OR: candWhereOr },
          take: Math.min(6, limit),
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            state: { select: { name: true } },
            currentParty: { select: { abbreviation: true, name: true } },
            electionResults: {
              take: 1,
              orderBy: [{ election: { year: "desc" } }, { createdAt: "desc" }],
              select: {
                constituency: { select: { name: true } },
                party: { select: { abbreviation: true } },
              },
            },
          },
        }),
        prisma.party.findMany({
          where: {
            OR: [
              { abbreviation: { contains: trimmed, mode: "insensitive" } },
              { name: { contains: trimmed, mode: "insensitive" } },
            ],
          },
          take: 3,
          orderBy: { abbreviation: "asc" },
          select: { id: true, abbreviation: true, name: true },
        }),
        prisma.constituency.findMany({
          where: { name: { contains: trimmed, mode: "insensitive" } },
          take: 3,
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            level: true,
            state: { select: { name: true } },
          },
        }),
        prisma.state.findMany({
          where: {
            OR: [
              { name: { contains: trimmed, mode: "insensitive" } },
              { code: { contains: trimmed, mode: "insensitive" } },
            ],
          },
          take: 2,
          orderBy: { name: "asc" },
          select: { id: true, name: true, code: true },
        }),
      ]);

      return {
        candidates,
        parties,
        constituencies,
        states,
      };
    });
  }
}

export const searchRepository = new SearchRepository();
