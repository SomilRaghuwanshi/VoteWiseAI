import {
  DynamicSearchParams,
  SearchCategory,
  searchRepository,
} from "../repositories/search.repository.js";
import {
  computeRecordCompletenessScore,
  getInitials,
  isWinningElectionResult,
} from "../utils/contestMetrics.js";

function normalizeCategory(raw?: string): SearchCategory {
  const val = (raw || "").trim().toLowerCase();
  if (val === "candidate" || val === "candidates") return "Candidate";
  if (val === "party" || val === "parties") return "Party";
  if (val === "constituency" || val === "constituencies") return "Constituency";
  if (val === "state" || val === "states") return "State";
  return "All";
}

export class SearchService {
  async getFilterOptions() {
    return searchRepository.getFilterOptions();
  }

  async executeSearch(paramsOrQuery?: DynamicSearchParams | string, legacyLimit: number = 12) {
    const params: DynamicSearchParams =
      typeof paramsOrQuery === "string" || paramsOrQuery === undefined
        ? { query: paramsOrQuery || "", limit: legacyLimit, page: 1, category: "All" }
        : paramsOrQuery;

    const rawCategory = normalizeCategory(params.category);
    const trimmedQuery = params.query?.trim() || "";
    const state = params.state?.trim() || "";
    const party = params.party?.trim() || "";
    const constituency = params.constituency?.trim() || "";
    const education = params.education?.trim() || "";
    const profession = params.profession?.trim() || "";
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 12));

    // When a State/Education/Profession filter is applied alongside Category = All,
    // default scope to Candidates in that state/filter so suggestions & results return candidates only.
    const category: SearchCategory =
      rawCategory === "All" && (state || education || profession) ? "Candidate" : rawCategory;

    const rawResults = await searchRepository.searchFiltered({
      query: trimmedQuery,
      category,
      state,
      party,
      constituency,
      education,
      profession,
      page,
      limit,
    });

    const formattedStates = rawResults.states.map((s) => ({
      type: "State" as const,
      id: s.id,
      name: s.name,
      code: s.code,
      candidatesCount: (s as unknown as { _count?: { candidates?: number } })._count?.candidates ?? 0,
      constituenciesCount:
        (s as unknown as { _count?: { constituencies?: number } })._count?.constituencies ?? 0,
      electionsCount: (s as unknown as { _count?: { elections?: number } })._count?.elections ?? 0,
    }));

    const formattedConstituencies = rawResults.constituencies.map((con) => ({
      type: "Constituency" as const,
      id: con.id,
      name: con.name,
      level: con.level,
      seatNo: con.seatNo,
      state: con.state?.name || "India",
      resultsCount: con._count?.electionResults ?? 0,
    }));

    const formattedParties = rawResults.parties.map((p) => ({
      type: "Party" as const,
      id: p.id,
      abbreviation: p.abbreviation,
      name: p.name || p.abbreviation,
      isNational: p.isNational,
      colorHex: p.colorHex,
      candidatesCount: p._count?.candidates ?? 0,
      contestsCount: p._count?.electionResults ?? 0,
    }));

    const formattedCandidates = rawResults.candidates.map((c) => {
      const initials = getInitials(c.name);

      const sortedResults = [...c.electionResults].sort(
        (a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
      );
      const latestResult = sortedResults[0];
      const partyName = c.currentParty?.name || latestResult?.party?.name || "Independent";
      const partyShort =
        c.currentParty?.abbreviation || latestResult?.party?.abbreviation || "IND";
      const constName = latestResult?.constituency?.name || "Constituency";
      const stateName = c.state?.name || "India";

      const winsCount = sortedResults.filter((er) =>
        isWinningElectionResult(er.position, er.resultStatus)
      ).length;
      const affidavitScore = computeRecordCompletenessScore({
        stateId: c.stateId,
        currentPartyId: c.currentPartyId,
        education: c.education,
        totalAssets: c.totalAssets,
        liabilities: c.liabilities,
        attendancePct: c.attendancePct,
        questionsAsked: c.questionsAsked,
        debatesCount: c.debatesCount,
        electionResultsCount: sortedResults.length,
      });

      return {
        type: "Candidate" as const,
        id: c.id,
        name: c.name,
        initials,
        party: partyName,
        partyShort,
        constituency: constName,
        state: stateName,
        currentParty: c.currentParty,
        education: c.education || "Not Disclosed",
        profession:
          (c as unknown as { profession?: string | null }).profession ||
          "Public Representative",
        netAssetsMillions: c.totalAssets ? Number(c.totalAssets) / 1_000_000 : 0,
        liabilitiesMillions: c.liabilities ? Number(c.liabilities) / 1_000_000 : 0,
        criminalCases: c.criminalCases || 0,
        seriousCases: 0,
        attendanceRate: c.attendancePct ?? 0,
        affidavitScore,
        assetGrowthPct: 0,
        termsServed: winsCount,
        accentGradient: "from-[#4C2FE5] to-[#6D4EFF]",
        aiSummary:
          c.aiSummary ||
          `${c.name} has ${sortedResults.length} recorded election contest(s) representing ${partyShort} in ${stateName}.`,
        keyHighlights: [
          `${winsCount} recorded win(s) across ${sortedResults.length} contested cycle(s)`,
          `Primary political affiliation: ${partyName} (${partyShort})`,
          `Key constituency presence in ${constName}, ${stateName}`,
        ],
        assetHistory: [],
        electionHistory: sortedResults.map((er) => {
          const isWinner = isWinningElectionResult(er.position, er.resultStatus);
          const sharePct =
            typeof er.voteSharePct === "number" && er.voteSharePct > 0 ? er.voteSharePct : 0;
          const votes = Math.round(er.votes || 0);
          return {
            year: String(er.election?.year || ""),
            constituency: er.constituency?.name || constName,
            result: isWinner ? ("Won" as const) : ("Runner-up" as const),
            votes,
            voteSharePct: sharePct,
            voteShare:
              sharePct > 0
                ? `${sharePct.toFixed(1)}%`
                : er.resultStatus === "unopposed"
                ? "Unopposed"
                : `${votes.toLocaleString()} votes`,
          };
        }),
      };
    });

    const results = [
      ...formattedStates,
      ...formattedConstituencies,
      ...formattedParties,
      ...formattedCandidates,
    ];

    const suggestions: Array<{
      id: string;
      text: string;
      subtext?: string;
      type: "Candidate" | "Party" | "Constituency" | "State";
      candidateId?: string;
      entityId?: string;
      filterValue?: string;
      stateName?: string;
    }> = [];

    const stateLimit = category === "State" ? limit : 3;
    const constLimit = category === "Constituency" ? limit : 4;
    const partyLimit = category === "Party" ? limit : 4;
    const candLimit = category === "Candidate" ? limit : 6;

    for (const s of formattedStates.slice(0, stateLimit)) {
      suggestions.push({
        id: `state-${s.id}`,
        text: s.name,
        subtext: `${s.candidatesCount.toLocaleString()} candidates · ${s.constituenciesCount.toLocaleString()} constituencies`,
        type: "State",
        entityId: s.id,
        filterValue: s.name,
        stateName: s.name,
      });
    }

    for (const con of formattedConstituencies.slice(0, constLimit)) {
      suggestions.push({
        id: `const-${con.id}`,
        text: con.name,
        subtext: `${con.level} · ${con.state}`,
        type: "Constituency",
        entityId: con.id,
        filterValue: con.name,
        stateName: con.state,
      });
    }

    for (const p of formattedParties.slice(0, partyLimit)) {
      suggestions.push({
        id: `party-${p.id}`,
        text: p.name || p.abbreviation,
        subtext: state
          ? `${p.abbreviation} · Active in ${state}`
          : `${p.abbreviation} · ${p.candidatesCount.toLocaleString()} candidates`,
        type: "Party",
        entityId: p.id,
        filterValue: p.abbreviation,
      });
    }

    for (const c of formattedCandidates.slice(0, candLimit)) {
      suggestions.push({
        id: `cand-${c.id}`,
        text: c.name,
        subtext: `${c.partyShort} • ${c.constituency}, ${c.state}`,
        type: "Candidate",
        candidateId: c.id,
        entityId: c.id,
        filterValue: c.name,
      });
    }

    return {
      query: trimmedQuery,
      category,
      filters: {
        state,
        party,
        constituency,
        education,
        profession,
      },
      page: rawResults.page,
      limit: rawResults.limit,
      total: rawResults.totalCount,
      totalCount: rawResults.totalCount,
      totalPages: rawResults.availablePages,
      availablePages: rawResults.availablePages,
      counts: rawResults.counts,
      results,
      candidates: formattedCandidates,
      parties: formattedParties,
      constituencies: formattedConstituencies,
      states: formattedStates,
      suggestions: suggestions.slice(0, Math.min(12, limit)),
    };
  }

  async getSuggestions(paramsOrQuery?: DynamicSearchParams | string, limit: number = 8) {
    const params: DynamicSearchParams =
      typeof paramsOrQuery === "string" || paramsOrQuery === undefined
        ? { query: paramsOrQuery || "", limit, page: 1, category: "All" }
        : { ...paramsOrQuery, limit: paramsOrQuery.limit ?? limit, page: 1 };

    if (!params.query?.trim() && !params.state && !params.education && !params.profession) {
      return [];
    }

    const rawCategory = normalizeCategory(params.category);
    const hasCandidateScopedFilter = Boolean(
      params.state?.trim() || params.education?.trim() || params.profession?.trim()
    );

    if (rawCategory === "All" && !hasCandidateScopedFilter && params.query?.trim()) {
      const grouped = await searchRepository.searchAll(
        params.query.trim(),
        params.limit ?? limit
      );
      const mixedSuggestions: Array<{
        id: string;
        text: string;
        subtext?: string;
        type: "Candidate" | "Party" | "Constituency" | "State";
        candidateId?: string;
        entityId?: string;
        filterValue?: string;
        stateName?: string;
      }> = [];

      for (const s of grouped.states.slice(0, 2)) {
        mixedSuggestions.push({
          id: `state-${s.id}`,
          text: s.name,
          subtext: "State",
          type: "State",
          entityId: s.id,
          filterValue: s.name,
          stateName: s.name,
        });
      }
      for (const con of grouped.constituencies.slice(0, 3)) {
        const stName = con.state?.name || "India";
        mixedSuggestions.push({
          id: `const-${con.id}`,
          text: con.name,
          subtext: `${con.level} • ${stName}`,
          type: "Constituency",
          entityId: con.id,
          filterValue: con.name,
          stateName: stName,
        });
      }
      for (const p of grouped.parties.slice(0, 3)) {
        mixedSuggestions.push({
          id: `party-${p.id}`,
          text: p.name || p.abbreviation,
          subtext: p.abbreviation,
          type: "Party",
          entityId: p.id,
          filterValue: p.abbreviation,
        });
      }
      for (const c of grouped.candidates) {
        const pAbbr = c.currentParty?.abbreviation || c.electionResults?.[0]?.party?.abbreviation || "IND";
        const cConst = c.electionResults?.[0]?.constituency?.name || "Constituency";
        const cState = c.state?.name || "India";
        mixedSuggestions.push({
          id: `cand-${c.id}`,
          text: c.name,
          subtext: `${pAbbr} • ${cConst}, ${cState}`,
          type: "Candidate",
          candidateId: c.id,
          entityId: c.id,
          filterValue: c.name,
        });
      }

      return mixedSuggestions.slice(0, params.limit ?? limit);
    }

    const res = await this.executeSearch(params);
    return res.suggestions;
  }
}

export const searchService = new SearchService();
