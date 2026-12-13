import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { appCache } from "../utils/cache.js";

export interface CandidateQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  party?: string;
  state?: string;
  constituency?: string;
  sortBy?: "name" | "votes" | "year" | "createdAt";
  sortOrder?: "asc" | "desc";
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CACHE_TTL_MS = 5 * 60 * 1000;

export const candidateListSelect = {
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
  currentParty: { select: { id: true, abbreviation: true, name: true, colorHex: true } },
  electionResults: {
    take: 2,
    orderBy: [{ election: { year: "desc" } }, { createdAt: "desc" }] as Prisma.ElectionResultOrderByWithRelationInput[],
    select: {
      electionId: true,
      constituencyId: true,
      votes: true,
      voteSharePct: true,
      position: true,
      resultStatus: true,
      election: { select: { year: true, type: true } },
      constituency: { select: { name: true, level: true } },
      party: { select: { abbreviation: true, name: true } },
    },
  },
} satisfies Prisma.CandidateSelect;

export const candidateDetailSelect = {
  id: true,
  name: true,
  stateId: true,
  currentPartyId: true,
  gender: true,
  education: true,
  totalAssets: true,
  liabilities: true,
  criminalCases: true,
  attendancePct: true,
  questionsAsked: true,
  debatesCount: true,
  aiSummary: true,
  state: { select: { id: true, name: true, code: true } },
  currentParty: { select: { id: true, abbreviation: true, name: true, colorHex: true } },
  electionResults: {
    orderBy: [{ election: { year: "desc" } }, { createdAt: "desc" }] as Prisma.ElectionResultOrderByWithRelationInput[],
    select: {
      electionId: true,
      constituencyId: true,
      votes: true,
      voteSharePct: true,
      position: true,
      resultStatus: true,
      election: { select: { year: true, type: true } },
      constituency: {
        select: {
          name: true,
          level: true,
          state: { select: { id: true, name: true, code: true } },
        },
      },
      party: { select: { abbreviation: true, name: true } },
    },
  },
} satisfies Prisma.CandidateSelect;

export class CandidateRepository {
  private async resolveStateId(stateName: string): Promise<string | null> {
    const map = await appCache.getOrSet("search:stateNameMap", CACHE_TTL_MS, async () => {
      const states = await prisma.state.findMany({ select: { id: true, name: true, code: true } });
      const entries: Array<[string, string]> = [];
      for (const s of states) {
        entries.push([s.name.trim().toLowerCase(), s.id]);
        if (s.code) entries.push([s.code.trim().toLowerCase(), s.id]);
      }
      return Object.fromEntries(entries) as Record<string, string>;
    });
    return map[stateName.trim().toLowerCase()] ?? null;
  }

  private async resolvePartyId(partyAbbr: string): Promise<string | null> {
    const map = await appCache.getOrSet("candidate:partyAbbrMap", CACHE_TTL_MS, async () => {
      const parties = await prisma.party.findMany({ select: { id: true, abbreviation: true } });
      return Object.fromEntries(
        parties.map((p) => [p.abbreviation.trim().toLowerCase(), p.id])
      ) as Record<string, string>;
    });
    return map[partyAbbr.trim().toLowerCase()] ?? null;
  }

  async findMany(params: CandidateQueryParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const search = params.search?.trim() || "";
    const party = params.party?.trim() || "";
    const state = params.state?.trim() || "";
    const constituency = params.constituency?.trim() || "";
    const sortField = params.sortBy || "name";
    const sortDir = params.sortOrder || "asc";

    const isUnfiltered = !search && !party && !state && !constituency;
    const isDefaultPageOne =
      isUnfiltered && page === 1 && limit <= 25 && sortField === "name" && sortDir === "asc";

    const cacheKey = isDefaultPageOne
      ? `candidates:default:p1:l${limit}`
      : `candidates:list:${JSON.stringify({
          p: page,
          l: limit,
          q: search.toLowerCase(),
          pa: party.toLowerCase(),
          st: state.toLowerCase(),
          co: constituency.toLowerCase(),
          sb: sortField,
          so: sortDir,
        })}`;

    const ttlMs = isDefaultPageOne ? CACHE_TTL_MS : 2 * 60 * 1000;

    return appCache.getOrSet(cacheKey, ttlMs, async () => {
      const where: Prisma.CandidateWhereInput = {};

      if (search) {
        const lowerSearch = search.toLowerCase();
        const normalizedSearch = lowerSearch
          .replace(/[^a-z0-9\s]+/g, " ")
          .replace(/\s+/g, " ")
          .trim();

        // Single-column GIN trigram lookup when punctuation normalization doesn't change the term
        if (normalizedSearch && normalizedSearch === lowerSearch) {
          where.normalizedName = { contains: normalizedSearch, mode: "insensitive" };
        } else {
          where.OR = [
            { name: { contains: search, mode: "insensitive" } },
            { normalizedName: { contains: normalizedSearch || lowerSearch, mode: "insensitive" } },
          ];
        }
      }

      if (party) {
        const partyId = await this.resolvePartyId(party);
        if (partyId) {
          where.currentPartyId = partyId;
        } else {
          where.currentParty = {
            abbreviation: { equals: party, mode: "insensitive" },
          };
        }
      }

      if (state) {
        const stateId = await this.resolveStateId(state);
        if (stateId) {
          where.stateId = stateId;
        } else {
          where.state = {
            name: { equals: state, mode: "insensitive" },
          };
        }
      }

      if (constituency) {
        where.electionResults = {
          some: {
            constituency: {
              name: { contains: constituency, mode: "insensitive" },
            },
          },
        };
      }

      return this.executeFindMany(where, page, limit, skip, sortField, sortDir, isUnfiltered);
    });
  }

  private async executeFindMany(
    where: Prisma.CandidateWhereInput,
    page: number,
    limit: number,
    skip: number,
    sortField: string,
    sortDir: "asc" | "desc",
    isUnfiltered: boolean
  ) {
    const orderBy: Prisma.CandidateOrderByWithRelationInput = { [sortField]: sortDir };

    const countPromise = isUnfiltered
      ? appCache.getOrSet("candidates:total_count", CACHE_TTL_MS, () => prisma.candidate.count())
      : prisma.candidate.count({ where });

    const [total, candidates] = await Promise.all([
      countPromise,
      prisma.candidate.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: candidateListSelect,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      candidates,
    };
  }

  async findById(id: string) {
    const trimmed = id.trim();
    if (!trimmed) return null;

    const cacheKey = `candidate:byId:${trimmed.toLowerCase()}`;
    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      if (UUID_REGEX.test(trimmed)) {
        return prisma.candidate.findUnique({
          where: { id: trimmed },
          select: candidateDetailSelect,
        });
      }

      return prisma.candidate.findFirst({
        where: {
          normalizedName: trimmed.toLowerCase().replace(/-/g, " "),
        },
        select: candidateDetailSelect,
      });
    });
  }
}

export const candidateRepository = new CandidateRepository();
