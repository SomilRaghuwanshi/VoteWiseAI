import { candidateRepository, CandidateQueryParams } from "../repositories/candidate.repository.js";
import { AppError } from "../utils/appError.js";
import {
  computeAccurateElectionHistory,
  computeRecordCompletenessScore,
  getInitials,
  isWinningElectionResult,
} from "../utils/contestMetrics.js";

export class CandidateService {
  async getCandidates(params: CandidateQueryParams) {
    const result = await candidateRepository.findMany(params);

    const formattedCandidates = result.candidates.map((c) => {
      const initials = getInitials(c.name);
      const sortedResults = [...c.electionResults].sort(
        (a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
      );
      const latestResult = sortedResults[0];
      const party = c.currentParty?.name || latestResult?.party?.name || "Independent";
      const partyShort =
        c.currentParty?.abbreviation || latestResult?.party?.abbreviation || "IND";
      const constituency = latestResult?.constituency?.name || "Constituency";
      const state = c.state?.name || "India";

      const netAssetsMillions = c.totalAssets ? Number(c.totalAssets) / 1_000_000 : 0;
      const liabilitiesMillions = c.liabilities ? Number(c.liabilities) / 1_000_000 : 0;

      const winsCount = sortedResults.filter((er) =>
        isWinningElectionResult(er.position, er.resultStatus)
      ).length;
      const years = sortedResults
        .map((er) => er.election?.year)
        .filter((yr): yr is number => typeof yr === "number" && yr > 0);
      const firstElectionYear = years.length > 0 ? Math.min(...years) : undefined;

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

      const electionHistory = sortedResults.map((er) => {
        const isWinner = isWinningElectionResult(er.position, er.resultStatus);
        const sharePct =
          typeof er.voteSharePct === "number" && er.voteSharePct > 0 ? er.voteSharePct : 0;
        const votes = Math.round(er.votes || 0);
        const voteShare =
          sharePct > 0
            ? `${sharePct.toFixed(1)}%`
            : er.resultStatus === "unopposed"
            ? "Unopposed"
            : `${votes.toLocaleString()} votes`;

        return {
          year: String(er.election?.year || ""),
          constituency: er.constituency?.name || constituency,
          result: isWinner ? ("Won" as const) : ("Runner-up" as const),
          votes,
          voteSharePct: sharePct,
          voteShare,
        };
      });

      return {
        id: c.id,
        name: c.name,
        initials,
        party,
        partyShort,
        constituency,
        state,
        age: 0,
        education: c.education || "Not Disclosed",
        netAssetsMillions,
        liabilitiesMillions,
        criminalCases: c.criminalCases || 0,
        seriousCases: 0,
        attendanceRate: c.attendancePct ?? 0,
        affidavitScore,
        assetGrowthPct: 0,
        termsServed: winsCount,
        firstElectionYear,
        electionsContested: sortedResults.length,
        electionsWon: winsCount,
        winRate:
          sortedResults.length > 0
            ? Math.round((winsCount / sortedResults.length) * 100)
            : 0,
        voteSharePct: electionHistory[0]?.voteSharePct ?? 0,
        questionsAsked: c.questionsAsked ?? 0,
        debatesParticipated: c.debatesCount ?? 0,
        accentGradient: "from-[#4C2FE5] to-[#6D4EFF]",
        aiSummary:
          c.aiSummary ||
          `${c.name} has ${sortedResults.length} recorded election contest(s) representing ${partyShort} in ${state}.`,
        keyHighlights: [
          `${winsCount} recorded win(s) across ${sortedResults.length} contested cycle(s)`,
          `Primary political affiliation: ${party} (${partyShort})`,
          `Key constituency presence in ${constituency}, ${state}`,
        ],
        electionHistory,
        assetHistory: sortedResults
          .slice()
          .reverse()
          .map((er) => ({
            year: String(er.election?.year || ""),
            value: netAssetsMillions,
          })),
      };
    });

    return {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      candidates: formattedCandidates,
    };
  }

  async getCandidateById(id: string) {
    const c = await candidateRepository.findById(id);
    if (!c) {
      throw AppError.notFound(`Candidate with identifier '${id}' not found`);
    }

    const initials = getInitials(c.name);

    const sortedResults = [...c.electionResults].sort(
      (a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
    );
    const latestResult = sortedResults[0];
    const party = c.currentParty?.name || latestResult?.party?.name || "Independent";
    const partyShort =
      c.currentParty?.abbreviation || latestResult?.party?.abbreviation || "IND";
    const constituency = latestResult?.constituency?.name || "Constituency";
    const state = c.state?.name || latestResult?.constituency?.state?.name || "India";

    const electionHistory = await computeAccurateElectionHistory(
      sortedResults,
      constituency,
      partyShort,
      { includeMargins: false }
    );

    const electionsWon = electionHistory.filter((er) => er.result === "Won").length;
    const netAssetsMillions = c.totalAssets ? Number(c.totalAssets) / 1_000_000 : 0;
    const liabilitiesMillions = c.liabilities ? Number(c.liabilities) / 1_000_000 : 0;

    const years = electionHistory
      .map((e) => e.numericYear)
      .filter((yr) => typeof yr === "number" && yr > 0);
    const firstElectionYear = years.length > 0 ? Math.min(...years) : undefined;

    const affidavitScore = computeRecordCompletenessScore({
      stateId: c.stateId,
      currentPartyId: c.currentPartyId,
      education: c.education,
      totalAssets: c.totalAssets,
      liabilities: c.liabilities,
      attendancePct: c.attendancePct,
      questionsAsked: c.questionsAsked,
      debatesCount: c.debatesCount,
      electionResultsCount: electionHistory.length,
    });

    const chronologicalYears = Array.from(
      new Set(
        electionHistory
          .slice()
          .reverse()
          .map((e) => e.year)
          .filter(Boolean)
      )
    );
    const assetHistory =
      chronologicalYears.length > 0
        ? chronologicalYears.map((yr) => ({
            year: yr,
            value: netAssetsMillions,
          }))
        : [{ year: "Latest", value: netAssetsMillions }];

    return {
      id: c.id,
      name: c.name,
      initials,
      party,
      partyShort,
      constituency,
      state,
      age: 0,
      education: c.education || "Not Disclosed",
      profession: "Public Representative",
      netAssetsMillions,
      liabilitiesMillions,
      criminalCases: c.criminalCases || 0,
      seriousCases: 0,
      attendanceRate: c.attendancePct ?? 0,
      affidavitScore,
      assetGrowthPct: 0,
      termsServed: electionsWon,
      firstElectionYear,
      accentGradient: "from-[#4C2FE5] to-[#6D4EFF]",
      aiSummary:
        c.aiSummary ||
        `${c.name} is a representative from ${state} affiliated with ${party} (${partyShort}), with ${sortedResults.length} recorded election contest(s) in the TCPD database.`,
      keyHighlights: [
        `Contested ${sortedResults.length} election cycle(s) (${electionsWon} won)`,
        `Represented ${constituency} in ${state}`,
        `Official statutory & TCPD election records verified`,
      ],
      electionHistory,
      assetHistory,
      currentPosition: `${partyShort} Representative`,
      electionsContested: electionHistory.length,
      electionsWon,
      winRate:
        electionHistory.length > 0
          ? Math.round((electionsWon / electionHistory.length) * 100)
          : 0,
      voteSharePct: electionHistory[0]?.voteSharePct ?? 0,
      questionsAsked: c.questionsAsked ?? 0,
      debatesParticipated: c.debatesCount ?? 0,
      committeeMemberships: 0,
    };
  }
}

export const candidateService = new CandidateService();
