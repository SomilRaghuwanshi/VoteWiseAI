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
  async findMany(params: CandidateQueryParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const search = params.search?.trim();
    const party = params.party?.trim();
    const state = params.state?.trim();
    const constituency = params.constituency?.trim();
    const sortField = params.sortBy || "name";
    const sortDir = params.sortOrder || "asc";

    const isUnfiltered = !search && !party && !state && !constituency;
    if (isUnfiltered && page === 1 && limit <= 25 && sortField === "name" && sortDir === "asc") {
      const cacheKey = `candidates:default:p1:l${limit}`;
      return appCache.getOrSet(cacheKey, CACHE_TTL_MS, () =>
        this.executeFindMany({}, page, limit, skip, sortField, sortDir, true)
      );
    }

    const where: Prisma.CandidateWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { normalizedName: { contains: search.toLowerCase(), mode: "insensitive" } },
      ];
    }

    if (party) {
      where.currentParty = {
        abbreviation: { equals: party, mode: "insensitive" },
      };
    }

    if (state) {
      where.state = {
        name: { equals: state, mode: "insensitive" },
      };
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
