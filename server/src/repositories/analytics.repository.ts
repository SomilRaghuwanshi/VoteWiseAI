import { prisma } from "../config/prisma.js";
import { appCache } from "../utils/cache.js";

export interface AnalyticsFilter {
  state?: string;
  party?: string;
  year?: number;
  fromYear?: number;
  toYear?: number;
  type?: string;
  constituency?: string;
  level?: string;
  search?: string;
  limit?: number;
  page?: number;
}

const WIN_CONDITION_SQL = `(er.position = 1 OR er."resultStatus" IN ('highest_votes', 'unopposed', 'verified_source_correction'))`;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes for read-only analytical aggregations

function normalizeCacheKey(prefix: string, filter: AnalyticsFilter): string {
  const normalized = {
    state: filter.state?.trim().toLowerCase() || "",
    party: filter.party?.trim().toLowerCase() || "",
    year: filter.year ?? "",
    fromYear: filter.fromYear ?? "",
    toYear: filter.toYear ?? "",
    type: filter.type?.trim().toUpperCase() || "",
    constituency: filter.constituency?.trim().toLowerCase() || "",
    level: filter.level?.trim().toUpperCase() || "",
    search: filter.search?.trim().toLowerCase() || "",
    limit: filter.limit ?? "",
    page: filter.page ?? "",
  };
  return `${prefix}:${JSON.stringify(normalized)}`;
}

function buildWhereClause(filter: AnalyticsFilter): {
  whereSql: string;
  values: unknown[];
  hasFilters: boolean;
} {
  const clauses: string[] = [];
  const values: unknown[] = [];

  const pushParam = (val: unknown): string => {
    values.push(val);
    return `$${values.length}`;
  };

  if (filter.state?.trim()) {
    const p = pushParam(filter.state.trim());
    clauses.push(`(LOWER(s.name) = LOWER(${p}) OR LOWER(COALESCE(s.code, '')) = LOWER(${p}))`);
  }

  if (filter.party?.trim()) {
    const p = pushParam(filter.party.trim());
    clauses.push(`(LOWER(p.abbreviation) = LOWER(${p}) OR LOWER(COALESCE(p.name, '')) = LOWER(${p}))`);
  }

  if (typeof filter.year === "number" && !Number.isNaN(filter.year)) {
    const p = pushParam(filter.year);
    clauses.push(`e.year = ${p}`);
  }

  if (typeof filter.fromYear === "number" && !Number.isNaN(filter.fromYear)) {
    const p = pushParam(filter.fromYear);
    clauses.push(`e.year >= ${p}`);
  }

  if (typeof filter.toYear === "number" && !Number.isNaN(filter.toYear)) {
    const p = pushParam(filter.toYear);
    clauses.push(`e.year <= ${p}`);
  }

  if (filter.type?.trim()) {
    const p = pushParam(filter.type.trim());
    clauses.push(`LOWER(e.type) = LOWER(${p})`);
  }

  if (filter.constituency?.trim()) {
    const p = pushParam(filter.constituency.trim());
    clauses.push(`LOWER(con.name) = LOWER(${p})`);
  }

  if (filter.level?.trim()) {
    const p = pushParam(filter.level.trim());
    clauses.push(`LOWER(con.level) = LOWER(${p})`);
  }

  const hasFilters = clauses.length > 0;
  const whereSql = hasFilters ? `WHERE ${clauses.join(" AND ")}` : "";
  return { whereSql, values, hasFilters };
}

export class AnalyticsRepository {
  async getOverview(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:overview", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values, hasFilters } = buildWhereClause(filter);

      const query = hasFilters
        ? `
          SELECT
            COUNT(DISTINCT er."candidateId")::int AS "totalCandidates",
            COUNT(DISTINCT er."electionId")::int AS "totalElections",
            COUNT(DISTINCT er."partyId")::int AS "totalParties",
            COUNT(DISTINCT er."constituencyId")::int AS "totalConstituencies",
            COUNT(DISTINCT con."stateId")::int AS "totalStates",
            COUNT(DISTINCT er.id)::int AS "totalResults",
            COUNT(DISTINCT er.id) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS "totalWins",
            COUNT(DISTINCT er.id) FILTER (WHERE er."resultStatus" = 'unopposed')::int AS "unopposedWins",
            COALESCE(ROUND(SUM(er.votes)), 0)::double precision AS "totalVotes",
            COALESCE(ROUND(AVG(NULLIF(er.votes, 0))), 0)::int AS "averageVotes",
            COALESCE(ROUND(MAX(er.votes)), 0)::double precision AS "maxVotes",
            COUNT(DISTINCT er.id) FILTER (WHERE e.type = 'GE')::int AS "geResultsCount",
            COUNT(DISTINCT er.id) FILTER (WHERE e.type = 'AE')::int AS "aeResultsCount",
            MIN(e.year)::int AS "minYear",
            MAX(e.year)::int AS "maxYear"
          FROM "ElectionResult" er
          JOIN "Election" e ON e.id = er."electionId"
          JOIN "Constituency" con ON con.id = er."constituencyId"
          JOIN "State" s ON s.id = con."stateId"
          JOIN "Party" p ON p.id = er."partyId"
          ${whereSql}
        `
        : `
          SELECT
            (SELECT COUNT(*)::int FROM "Candidate") AS "totalCandidates",
            (SELECT COUNT(*)::int FROM "Election") AS "totalElections",
            (SELECT COUNT(*)::int FROM "Party") AS "totalParties",
            (SELECT COUNT(*)::int FROM "Constituency") AS "totalConstituencies",
            (SELECT COUNT(*)::int FROM "State") AS "totalStates",
            COUNT(*)::int AS "totalResults",
            COUNT(*) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS "totalWins",
            COUNT(*) FILTER (WHERE er."resultStatus" = 'unopposed')::int AS "unopposedWins",
            COALESCE(ROUND(SUM(er.votes)), 0)::double precision AS "totalVotes",
            COALESCE(ROUND(AVG(NULLIF(er.votes, 0))), 0)::int AS "averageVotes",
            COALESCE(ROUND(MAX(er.votes)), 0)::double precision AS "maxVotes",
            COUNT(*) FILTER (WHERE e.type = 'GE')::int AS "geResultsCount",
            COUNT(*) FILTER (WHERE e.type = 'AE')::int AS "aeResultsCount",
            MIN(e.year)::int AS "minYear",
            MAX(e.year)::int AS "maxYear"
          FROM "ElectionResult" er
          JOIN "Election" e ON e.id = er."electionId"
        `;

      const rows = await prisma.$queryRawUnsafe<
        Array<{
          totalCandidates: number;
          totalElections: number;
          totalParties: number;
          totalConstituencies: number;
          totalStates: number;
          totalResults: number;
          totalWins: number;
          unopposedWins: number;
          totalVotes: number;
          averageVotes: number;
          maxVotes: number;
          geResultsCount: number;
          aeResultsCount: number;
          minYear: number | null;
          maxYear: number | null;
        }>
      >(query, ...values);

      const row = rows[0] || {
        totalCandidates: 0,
        totalElections: 0,
        totalParties: 0,
        totalConstituencies: 0,
        totalStates: 0,
        totalResults: 0,
        totalWins: 0,
        unopposedWins: 0,
        totalVotes: 0,
        averageVotes: 0,
        maxVotes: 0,
        geResultsCount: 0,
        aeResultsCount: 0,
        minYear: null,
        maxYear: null,
      };

      return row;
    });
  }

  async getStatesAnalytics(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:states", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values, hasFilters } = buildWhereClause(filter);
      const joinType = hasFilters ? "JOIN" : "LEFT JOIN";
      const limitSql =
        typeof filter.limit === "number" && filter.limit > 0
          ? `LIMIT ${Math.min(500, Math.floor(filter.limit))}`
          : "";

      const query = `
        WITH filtered AS (
          SELECT
            s.id,
            s.name,
            s.code,
            con.id AS constituency_id,
            er.id AS result_id,
            er."candidateId",
            er."partyId",
            er."electionId",
            er.votes,
            ${WIN_CONDITION_SQL} AS is_win
          FROM "State" s
          ${joinType} "Constituency" con ON con."stateId" = s.id
          ${joinType} "ElectionResult" er ON er."constituencyId" = con.id
          ${joinType} "Election" e ON e.id = er."electionId"
          ${joinType} "Party" p ON p.id = er."partyId"
          ${whereSql}
        ),
        totals AS (
          SELECT
            COALESCE(SUM(votes), 0)::double precision AS grand_votes,
            COUNT(DISTINCT result_id) FILTER (WHERE is_win)::double precision AS grand_wins
          FROM filtered
        )
        SELECT
          f.id,
          f.name,
          f.code,
          COUNT(DISTINCT f.constituency_id)::int AS "constituenciesCount",
          COUNT(DISTINCT f."candidateId")::int AS "candidatesCount",
          COUNT(DISTINCT f."electionId")::int AS "electionsCount",
          COUNT(DISTINCT f."partyId")::int AS "partiesCount",
          COUNT(DISTINCT f.result_id)::int AS "resultsCount",
          COUNT(DISTINCT f.result_id) FILTER (WHERE f.is_win)::int AS "winsCount",
          COALESCE(ROUND(SUM(f.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(f.votes, 0))), 0)::int AS "averageVotes",
          CASE
            WHEN t.grand_votes > 0
            THEN ROUND((COALESCE(SUM(f.votes), 0) / t.grand_votes * 100)::numeric, 2)::double precision
            ELSE 0
          END AS "voteSharePct",
          CASE
            WHEN t.grand_wins > 0
            THEN ROUND((COUNT(DISTINCT f.result_id) FILTER (WHERE f.is_win)::double precision / t.grand_wins * 100)::numeric, 2)::double precision
            ELSE 0
          END AS "seatSharePct"
        FROM filtered f
        CROSS JOIN totals t
        GROUP BY f.id, f.name, f.code, t.grand_votes, t.grand_wins
        ORDER BY f.name ASC
        ${limitSql}
      `;

      return prisma.$queryRawUnsafe<
        Array<{
          id: string;
          name: string;
          code: string | null;
          constituenciesCount: number;
          candidatesCount: number;
          electionsCount: number;
          partiesCount: number;
          resultsCount: number;
          winsCount: number;
          totalVotes: number;
          averageVotes: number;
          voteSharePct: number;
          seatSharePct: number;
        }>
      >(query, ...values);
    });
  }

  async getExplorerStatesAnalytics(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:explorer", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values, hasFilters } = buildWhereClause(filter);
      const joinType = hasFilters ? "JOIN" : "LEFT JOIN";

      const query = `
        WITH filtered AS (
          SELECT
            s.id AS state_id,
            s.name AS state_name,
            s.code AS state_code,
            con.id AS constituency_id,
            er.id AS result_id,
            er."candidateId" AS candidate_id,
            er."partyId" AS party_id,
            p.abbreviation AS party_abbr,
            p.name AS party_name,
            p."colorHex" AS party_color,
            er."electionId" AS election_id,
            er.votes,
            er."voteSharePct" AS vote_share_pct,
            c."totalAssets" AS total_assets,
            c."criminalCases" AS criminal_cases,
            c.education AS education,
            c.gender AS gender,
            ${WIN_CONDITION_SQL} AS is_win
          FROM "State" s
          ${joinType} "Constituency" con ON con."stateId" = s.id
          ${joinType} "ElectionResult" er ON er."constituencyId" = con.id
          ${joinType} "Election" e ON e.id = er."electionId"
          ${joinType} "Party" p ON p.id = er."partyId"
          ${joinType} "Candidate" c ON c.id = er."candidateId"
          ${whereSql}
        ),
        party_by_state AS (
          SELECT
            state_id,
            party_abbr,
            party_name,
            party_color,
            COUNT(DISTINCT result_id) FILTER (WHERE is_win)::int AS party_wins,
            COALESCE(SUM(votes), 0)::double precision AS party_votes,
            ROW_NUMBER() OVER (
              PARTITION BY state_id
              ORDER BY
                COUNT(DISTINCT result_id) FILTER (WHERE is_win) DESC,
                COALESCE(SUM(votes), 0) DESC,
                party_abbr ASC
            ) AS rn
          FROM filtered
          WHERE party_abbr IS NOT NULL
          GROUP BY state_id, party_abbr, party_name, party_color
        ),
        edu_by_state AS (
          SELECT
            state_id,
            education,
            COUNT(DISTINCT candidate_id)::int AS edu_count,
            ROW_NUMBER() OVER (
              PARTITION BY state_id
              ORDER BY COUNT(DISTINCT candidate_id) DESC, education ASC
            ) AS rn
          FROM filtered
          WHERE education IS NOT NULL AND BTRIM(education) <> '' AND LOWER(education) <> 'not disclosed'
          GROUP BY state_id, education
        ),
        cand_agg AS (
          SELECT DISTINCT
            state_id,
            candidate_id,
            total_assets,
            criminal_cases,
            education,
            gender
          FROM filtered
          WHERE candidate_id IS NOT NULL
        ),
        cand_state AS (
          SELECT
            state_id,
            COALESCE(AVG(NULLIF(total_assets, 0)), 0)::double precision AS avg_assets,
            COUNT(*) FILTER (WHERE total_assets IS NOT NULL AND total_assets > 0)::int AS disclosed_assets_count,
            COALESCE(SUM(COALESCE(criminal_cases, 0)), 0)::int AS total_criminal_cases,
            COUNT(*) FILTER (WHERE COALESCE(criminal_cases, 0) > 0)::int AS candidates_with_cases,
            COUNT(*) FILTER (
              WHERE education IS NOT NULL AND BTRIM(education) <> '' AND LOWER(education) <> 'not disclosed'
            )::int AS disclosed_education_count,
            COUNT(*) FILTER (WHERE LOWER(COALESCE(gender, '')) IN ('f', 'female', 'woman'))::int AS women_candidates_count,
            COUNT(*)::int AS total_unique_candidates
          FROM cand_agg
          GROUP BY state_id
        )
        SELECT
          f.state_id AS id,
          f.state_name AS name,
          f.state_code AS code,
          COUNT(DISTINCT f.constituency_id)::int AS "totalSeats",
          COUNT(DISTINCT f.result_id)::int AS "resultsCount",
          COUNT(DISTINCT f.result_id) FILTER (WHERE f.is_win)::int AS "winsCount",
          COUNT(DISTINCT f.candidate_id)::int AS "candidatesCount",
          COUNT(DISTINCT f.party_id)::int AS "partiesCount",
          COUNT(DISTINCT f.election_id)::int AS "electionsCount",
          COALESCE(ROUND(SUM(f.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(f.votes, 0))), 0)::int AS "averageVotes",
          wp.party_abbr AS "winningParty",
          wp.party_name AS "winningPartyName",
          wp.party_color AS "winningPartyColor",
          COALESCE(wp.party_wins, 0)::int AS "winningPartySeats",
          CASE
            WHEN COALESCE(SUM(f.votes), 0) > 0 AND wp.party_votes IS NOT NULL
            THEN ROUND((wp.party_votes / SUM(f.votes) * 100)::numeric, 2)::double precision
            ELSE 0
          END AS "winningPartyVoteSharePct",
          COALESCE(
            ROUND(AVG(NULLIF(f.vote_share_pct, 0))::numeric, 2)::double precision,
            CASE
              WHEN COALESCE(SUM(f.votes), 0) > 0 AND wp.party_votes IS NOT NULL
              THEN ROUND((wp.party_votes / SUM(f.votes) * 100)::numeric, 2)::double precision
              ELSE 0
            END
          ) AS "voteSharePct",
          ROUND((COALESCE(cs.avg_assets, 0) / 1000000.0)::numeric, 2)::double precision AS "avgAssetsMillions",
          COALESCE(cs.disclosed_assets_count, 0)::int AS "disclosedAssetsCount",
          COALESCE(cs.total_criminal_cases, 0)::int AS "totalCriminalCases",
          COALESCE(cs.candidates_with_cases, 0)::int AS "candidatesWithCases",
          COALESCE(es.education, 'Not Disclosed') AS "topEducation",
          COALESCE(cs.disclosed_education_count, 0)::int AS "disclosedEducationCount",
          COALESCE(cs.women_candidates_count, 0)::int AS "womenCandidatesCount",
          CASE
            WHEN COALESCE(cs.total_unique_candidates, 0) > 0
            THEN ROUND((cs.women_candidates_count::double precision / cs.total_unique_candidates * 100)::numeric, 1)::double precision
            ELSE 0
          END AS "womenSharePct"
        FROM filtered f
        LEFT JOIN party_by_state wp ON wp.state_id = f.state_id AND wp.rn = 1
        LEFT JOIN edu_by_state es ON es.state_id = f.state_id AND es.rn = 1
        LEFT JOIN cand_state cs ON cs.state_id = f.state_id
        GROUP BY
          f.state_id,
          f.state_name,
          f.state_code,
          wp.party_abbr,
          wp.party_name,
          wp.party_color,
          wp.party_wins,
          wp.party_votes,
          es.education,
          cs.avg_assets,
          cs.disclosed_assets_count,
          cs.total_criminal_cases,
          cs.candidates_with_cases,
          cs.disclosed_education_count,
          cs.women_candidates_count,
          cs.total_unique_candidates
        ORDER BY f.state_name ASC
      `;

      return prisma.$queryRawUnsafe<
        Array<{
          id: string;
          name: string;
          code: string | null;
          totalSeats: number;
          resultsCount: number;
          winsCount: number;
          candidatesCount: number;
          partiesCount: number;
          electionsCount: number;
          totalVotes: number;
          averageVotes: number;
          winningParty: string | null;
          winningPartyName: string | null;
          winningPartyColor: string | null;
          winningPartySeats: number;
          winningPartyVoteSharePct: number;
          voteSharePct: number;
          avgAssetsMillions: number;
          disclosedAssetsCount: number;
          totalCriminalCases: number;
          candidatesWithCases: number;
          topEducation: string;
          disclosedEducationCount: number;
          womenCandidatesCount: number;
          womenSharePct: number;
        }>
      >(query, ...values);
    });
  }

  async getPartiesAnalytics(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:parties", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values, hasFilters } = buildWhereClause(filter);
      const searchClauses: string[] = [];

      if (filter.search?.trim()) {
        values.push(`%${filter.search.trim()}%`);
        const idx = values.length;
        searchClauses.push(`(p.abbreviation ILIKE $${idx} OR COALESCE(p.name, '') ILIKE $${idx})`);
      }

      const existingConditions = whereSql ? [whereSql.replace(/^WHERE\s+/i, "")] : [];
      const allConditions = [...existingConditions, ...searchClauses];
      const finalWhereSql = allConditions.length > 0 ? `WHERE ${allConditions.join(" AND ")}` : "";
      const hasAnyFilter = hasFilters || searchClauses.length > 0;
      const joinType = hasAnyFilter ? "JOIN" : "LEFT JOIN";

      const limitSql =
        typeof filter.limit === "number" && filter.limit > 0
          ? `LIMIT ${Math.min(1000, Math.floor(filter.limit))}`
          : "";

      const query = `
        WITH filtered AS (
          SELECT
            p.id,
            p.abbreviation,
            p.name,
            p."isNational",
            p."colorHex",
            er.id AS result_id,
            er."candidateId",
            er."constituencyId",
            con."stateId",
            er.votes,
            ${WIN_CONDITION_SQL} AS is_win
          FROM "Party" p
          ${joinType} "ElectionResult" er ON er."partyId" = p.id
          ${joinType} "Election" e ON e.id = er."electionId"
          ${joinType} "Constituency" con ON con.id = er."constituencyId"
          ${joinType} "State" s ON s.id = con."stateId"
          ${finalWhereSql}
        ),
        totals AS (
          SELECT
            COALESCE(SUM(votes), 0)::double precision AS grand_votes,
            COUNT(DISTINCT result_id) FILTER (WHERE is_win)::double precision AS grand_wins
          FROM filtered
        )
        SELECT
          f.id,
          f.abbreviation,
          f.name,
          f."isNational" AS "isNational",
          f."colorHex" AS "colorHex",
          COUNT(DISTINCT f.result_id)::int AS "totalContests",
          COUNT(DISTINCT f.result_id) FILTER (WHERE f.is_win)::int AS "winsCount",
          COUNT(DISTINCT f."candidateId")::int AS "totalCandidates",
          COUNT(DISTINCT f."stateId")::int AS "statesCount",
          COUNT(DISTINCT f."constituencyId")::int AS "constituenciesCount",
          COALESCE(ROUND(SUM(f.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(f.votes, 0))), 0)::int AS "averageVotes",
          CASE
            WHEN t.grand_votes > 0
            THEN ROUND((COALESCE(SUM(f.votes), 0) / t.grand_votes * 100)::numeric, 2)::double precision
            ELSE 0
          END AS "voteSharePct",
          CASE
            WHEN t.grand_wins > 0
            THEN ROUND((COUNT(DISTINCT f.result_id) FILTER (WHERE f.is_win)::double precision / t.grand_wins * 100)::numeric, 2)::double precision
            ELSE 0
          END AS "seatSharePct",
          CASE
            WHEN COUNT(DISTINCT f.result_id) > 0
            THEN ROUND((COUNT(DISTINCT f.result_id) FILTER (WHERE f.is_win)::double precision / COUNT(DISTINCT f.result_id)::double precision * 100)::numeric, 2)::double precision
            ELSE 0
          END AS "winRatePct"
        FROM filtered f
        CROSS JOIN totals t
        GROUP BY f.id, f.abbreviation, f.name, f."isNational", f."colorHex", t.grand_votes, t.grand_wins
        ORDER BY "winsCount" DESC, "totalContests" DESC, f.abbreviation ASC
        ${limitSql}
      `;

      return prisma.$queryRawUnsafe<
        Array<{
          id: string;
          abbreviation: string;
          name: string | null;
          isNational: boolean;
          colorHex: string | null;
          totalContests: number;
          winsCount: number;
          totalCandidates: number;
          statesCount: number;
          constituenciesCount: number;
          totalVotes: number;
          averageVotes: number;
          voteSharePct: number;
          seatSharePct: number;
          winRatePct: number;
        }>
      >(query, ...values);
    });
  }

  async getElectionsAnalytics(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:elections", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values, hasFilters } = buildWhereClause(filter);
      const joinType = hasFilters ? "JOIN" : "LEFT JOIN";
      const page = Math.max(1, filter.page || 1);
      const limitSql =
        typeof filter.limit === "number" && filter.limit > 0
          ? `LIMIT ${Math.min(2000, Math.floor(filter.limit))} OFFSET ${(page - 1) * Math.min(2000, Math.floor(filter.limit))}`
          : "";

      const query = `
        SELECT
          e.id,
          e.year::int AS year,
          e.month::int AS month,
          e.type,
          COALESCE(s.name, 'National') AS state,
          e."assemblyNo"::int AS "assemblyNo",
          e."pollNo"::int AS "pollNo",
          COUNT(DISTINCT er.id)::int AS "resultsCount",
          COUNT(DISTINCT er.id) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS "winsCount",
          COUNT(DISTINCT er."candidateId")::int AS "candidatesCount",
          COUNT(DISTINCT er."partyId")::int AS "partiesCount",
          COUNT(DISTINCT er."constituencyId")::int AS "constituenciesCount",
          COALESCE(ROUND(SUM(er.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(er.votes, 0))), 0)::int AS "averageVotes"
        FROM "Election" e
        LEFT JOIN "State" es ON es.id = e."stateId"
        ${joinType} "ElectionResult" er ON er."electionId" = e.id
        ${joinType} "Constituency" con ON con.id = er."constituencyId"
        ${joinType} "State" s ON s.id = COALESCE(con."stateId", es.id)
        ${joinType} "Party" p ON p.id = er."partyId"
        ${whereSql}
        GROUP BY e.id, e.year, e.month, e.type, s.name, e."assemblyNo", e."pollNo"
        ORDER BY e.year DESC, e.type ASC, state ASC, e."assemblyNo" DESC
        ${limitSql}
      `;

      return prisma.$queryRawUnsafe<
        Array<{
          id: string;
          year: number;
          month: number | null;
          type: string;
          state: string;
          assemblyNo: number;
          pollNo: number;
          resultsCount: number;
          winsCount: number;
          candidatesCount: number;
          partiesCount: number;
          constituenciesCount: number;
          totalVotes: number;
          averageVotes: number;
        }>
      >(query, ...values);
    });
  }

  async getElectionTrends(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:trends", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values } = buildWhereClause(filter);

      const query = `
        SELECT
          e.year::int AS year,
          COUNT(DISTINCT e.id)::int AS "electionsCount",
          COUNT(DISTINCT e.id) FILTER (WHERE e.type = 'GE')::int AS "geElectionsCount",
          COUNT(DISTINCT e.id) FILTER (WHERE e.type = 'AE')::int AS "aeElectionsCount",
          COUNT(DISTINCT er.id)::int AS "resultsCount",
          COUNT(DISTINCT er.id) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS "winsCount",
          COUNT(DISTINCT er."candidateId")::int AS "candidatesCount",
          COUNT(DISTINCT er."partyId")::int AS "partiesCount",
          COUNT(DISTINCT er."constituencyId")::int AS "constituenciesCount",
          COUNT(DISTINCT con."stateId")::int AS "statesCount",
          COALESCE(ROUND(SUM(er.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(er.votes, 0))), 0)::int AS "averageVotes",
          COUNT(DISTINCT er.id) FILTER (WHERE e.type = 'GE')::int AS "geResultsCount",
          COUNT(DISTINCT er.id) FILTER (WHERE e.type = 'AE')::int AS "aeResultsCount",
          COALESCE(ROUND(SUM(er.votes) FILTER (WHERE e.type = 'GE')), 0)::double precision AS "geVotes",
          COALESCE(ROUND(SUM(er.votes) FILTER (WHERE e.type = 'AE')), 0)::double precision AS "aeVotes"
        FROM "ElectionResult" er
        JOIN "Election" e ON e.id = er."electionId"
        JOIN "Constituency" con ON con.id = er."constituencyId"
        JOIN "State" s ON s.id = con."stateId"
        JOIN "Party" p ON p.id = er."partyId"
        ${whereSql}
        GROUP BY e.year
        ORDER BY e.year ASC
      `;

      return prisma.$queryRawUnsafe<
        Array<{
          year: number;
          electionsCount: number;
          geElectionsCount: number;
          aeElectionsCount: number;
          resultsCount: number;
          winsCount: number;
          candidatesCount: number;
          partiesCount: number;
          constituenciesCount: number;
          statesCount: number;
          totalVotes: number;
          averageVotes: number;
          geResultsCount: number;
          aeResultsCount: number;
          geVotes: number;
          aeVotes: number;
        }>
      >(query, ...values);
    });
  }

  async getConstituenciesAnalytics(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:constituencies", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values, hasFilters } = buildWhereClause(filter);
      const searchClauses: string[] = [];

      if (filter.search?.trim()) {
        values.push(`%${filter.search.trim()}%`);
        searchClauses.push(`con.name ILIKE $${values.length}`);
      }

      const existingConditions = whereSql ? [whereSql.replace(/^WHERE\s+/i, "")] : [];
      const allConditions = [...existingConditions, ...searchClauses];
      const finalWhereSql = allConditions.length > 0 ? `WHERE ${allConditions.join(" AND ")}` : "";
      const hasAnyFilter = hasFilters || searchClauses.length > 0;
      const joinType = hasAnyFilter ? "JOIN" : "LEFT JOIN";

      const page = Math.max(1, filter.page || 1);
      const limitVal =
        typeof filter.limit === "number" && filter.limit > 0
          ? Math.min(2000, Math.floor(filter.limit))
          : 500;
      const offsetVal = (page - 1) * limitVal;

      const query = `
        SELECT
          con.id,
          con.name,
          s.name AS state,
          con.level,
          con.type,
          COUNT(DISTINCT er.id)::int AS "resultsCount",
          COUNT(DISTINCT er.id) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS "winsCount",
          COUNT(DISTINCT er."candidateId")::int AS "candidatesCount",
          COUNT(DISTINCT er."partyId")::int AS "partiesCount",
          COUNT(DISTINCT er."electionId")::int AS "electionsCount",
          COALESCE(ROUND(SUM(er.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(er.votes, 0))), 0)::int AS "averageVotes",
          COALESCE(ROUND(MAX(er.votes)), 0)::double precision AS "maxVotes"
        FROM "Constituency" con
        JOIN "State" s ON s.id = con."stateId"
        ${joinType} "ElectionResult" er ON er."constituencyId" = con.id
        ${joinType} "Election" e ON e.id = er."electionId"
        ${joinType} "Party" p ON p.id = er."partyId"
        ${finalWhereSql}
        GROUP BY con.id, con.name, s.name, con.level, con.type
        ORDER BY "totalVotes" DESC, "resultsCount" DESC, con.name ASC
        LIMIT ${limitVal} OFFSET ${offsetVal}
      `;

      return prisma.$queryRawUnsafe<
        Array<{
          id: string;
          name: string;
          state: string;
          level: string;
          type: string | null;
          resultsCount: number;
          winsCount: number;
          candidatesCount: number;
          partiesCount: number;
          electionsCount: number;
          totalVotes: number;
          averageVotes: number;
          maxVotes: number;
        }>
      >(query, ...values);
    });
  }

  async getCandidateStatistics(filter: AnalyticsFilter = {}) {
    const cacheKey = normalizeCacheKey("analytics:candidates", filter);

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const { whereSql, values } = buildWhereClause(filter);
      const topLimit =
        typeof filter.limit === "number" && filter.limit > 0
          ? Math.min(100, Math.floor(filter.limit))
          : 20;

      const summaryQuery = `
        WITH per_candidate AS (
          SELECT
            er."candidateId" AS id,
            COUNT(DISTINCT er.id)::int AS contests,
            COUNT(DISTINCT er.id) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS wins,
            COALESCE(SUM(er.votes), 0)::double precision AS total_votes,
            COALESCE(AVG(NULLIF(er.votes, 0)), 0)::double precision AS avg_votes
          FROM "ElectionResult" er
          JOIN "Election" e ON e.id = er."electionId"
          JOIN "Constituency" con ON con.id = er."constituencyId"
          JOIN "State" s ON s.id = con."stateId"
          JOIN "Party" p ON p.id = er."partyId"
          ${whereSql}
          GROUP BY er."candidateId"
        )
        SELECT
          COUNT(*)::int AS "totalCandidates",
          COUNT(*) FILTER (WHERE wins > 1)::int AS "multiTermCandidates",
          COUNT(*) FILTER (WHERE wins = 1)::int AS "singleTermCandidates",
          COALESCE(SUM(contests), 0)::int AS "totalContests",
          COALESCE(SUM(wins), 0)::int AS "totalWins",
          COALESCE(MAX(contests), 0)::int AS "maxContests",
          COALESCE(ROUND(AVG(contests)::numeric, 2), 0)::double precision AS "averageContestsPerCandidate",
          COALESCE(ROUND(AVG(NULLIF(avg_votes, 0))), 0)::int AS "averageVotesPerCandidate"
        FROM per_candidate
      `;

      const topQuery = `
        SELECT
          c.id,
          c.name,
          COALESCE(s_cand.name, 'India') AS state,
          COALESCE(p_cand.abbreviation, 'IND') AS "partyShort",
          COUNT(DISTINCT er.id)::int AS "contestsCount",
          COUNT(DISTINCT er.id) FILTER (WHERE ${WIN_CONDITION_SQL})::int AS "winsCount",
          COALESCE(ROUND(SUM(er.votes)), 0)::double precision AS "totalVotes",
          COALESCE(ROUND(AVG(NULLIF(er.votes, 0))), 0)::int AS "averageVotes",
          MIN(e.year)::int AS "firstYear",
          MAX(e.year)::int AS "latestYear"
        FROM "ElectionResult" er
        JOIN "Candidate" c ON c.id = er."candidateId"
        JOIN "Election" e ON e.id = er."electionId"
        JOIN "Constituency" con ON con.id = er."constituencyId"
        JOIN "State" s ON s.id = con."stateId"
        JOIN "Party" p ON p.id = er."partyId"
        LEFT JOIN "State" s_cand ON s_cand.id = c."stateId"
        LEFT JOIN "Party" p_cand ON p_cand.id = c."currentPartyId"
        ${whereSql}
        GROUP BY c.id, c.name, s_cand.name, p_cand.abbreviation
        ORDER BY "winsCount" DESC, "totalVotes" DESC, c.name ASC
        LIMIT ${topLimit}
      `;

      const [summaryRows, topCandidates] = await Promise.all([
        prisma.$queryRawUnsafe<
          Array<{
            totalCandidates: number;
            multiTermCandidates: number;
            singleTermCandidates: number;
            totalContests: number;
            totalWins: number;
            maxContests: number;
            averageContestsPerCandidate: number;
            averageVotesPerCandidate: number;
          }>
        >(summaryQuery, ...values),
        prisma.$queryRawUnsafe<
          Array<{
            id: string;
            name: string;
            state: string;
            partyShort: string;
            contestsCount: number;
            winsCount: number;
            totalVotes: number;
            averageVotes: number;
            firstYear: number | null;
            latestYear: number | null;
          }>
        >(topQuery, ...values),
      ]);

      return {
        summary: summaryRows[0] || {
          totalCandidates: 0,
          multiTermCandidates: 0,
          singleTermCandidates: 0,
          totalContests: 0,
          totalWins: 0,
          maxContests: 0,
          averageContestsPerCandidate: 0,
          averageVotesPerCandidate: 0,
        },
        topCandidates,
      };
    });
  }
}

export const analyticsRepository = new AnalyticsRepository();
