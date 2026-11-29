import { prisma } from "../config/prisma.js";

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

export class CandidateRepository {
  async findMany(params: CandidateQueryParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    // Search filter across candidate name
    if (params.search && params.search.trim()) {
      where.OR = [
        { name: { contains: params.search.trim(), mode: "insensitive" } },
        { normalizedName: { contains: params.search.trim().toLowerCase(), mode: "insensitive" } },
      ];
    }

    // Party filter
    if (params.party && params.party.trim()) {
      where.currentParty = {
        abbreviation: { equals: params.party.trim(), mode: "insensitive" },
      };
    }

    // State filter
    if (params.state && params.state.trim()) {
      where.state = {
        name: { equals: params.state.trim(), mode: "insensitive" },
      };
    }

    // Constituency filter
    if (params.constituency && params.constituency.trim()) {
      where.electionResults = {
        some: {
          constituency: {
            name: { contains: params.constituency.trim(), mode: "insensitive" },
          },
        },
      };
    }

    // Sorting order
    const sortField = params.sortBy || "name";
    const sortDir = params.sortOrder || "asc";
    const orderBy: Record<string, string> = { [sortField]: sortDir };

    try {
      const [total, candidates] = await Promise.all([
        prisma.candidate.count({ where }),
        prisma.candidate.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: {
            state: { select: { id: true, name: true, code: true } },
            currentParty: { select: { id: true, abbreviation: true, name: true, colorHex: true } },
            electionResults: {
              take: 5,
              orderBy: { createdAt: "desc" },
              include: {
                election: { select: { year: true, type: true } },
                constituency: { select: { name: true, level: true } },
                party: { select: { abbreviation: true, name: true } },
              },
            },
          },
        }),
      ]);

      return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        candidates,
      };
    } catch {
      // Fallback empty result if DB is unavailable
      return { total: 0, page, limit, totalPages: 0, candidates: [] };
    }
  }

  async findById(id: string) {
    try {
      const candidate = await prisma.candidate.findFirst({
        where: {
          OR: [{ id }, { normalizedName: id.toLowerCase().replace(/-/g, " ") }],
        },
        include: {
          state: true,
          currentParty: true,
          electionResults: {
            orderBy: { createdAt: "desc" },
            include: {
              election: true,
              constituency: { include: { state: true } },
              party: true,
            },
          },
        },
      });

      return candidate;
    } catch {
      return null;
    }
  }
}

export const candidateRepository = new CandidateRepository();
