import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { appCache } from "../utils/cache.js";

const CACHE_TTL_MS = 5 * 60 * 1000;

export class PartyRepository {
  async findAll(filter: { search?: string; state?: string; limit?: number } = {}) {
    const search = filter.search?.trim() || "";
    const state = filter.state?.trim() || "";
    const limit = filter.limit ? Math.min(500, Math.max(1, filter.limit)) : 100;
    const cacheKey = `parties:list:${search.toLowerCase()}:${state.toLowerCase()}:${limit}`;

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const conditions: Prisma.PartyWhereInput[] = [];
      if (search) {
        conditions.push({
          OR: [
            { abbreviation: { contains: search, mode: "insensitive" } },
            { name: { contains: search, mode: "insensitive" } },
          ],
        });
      }
      if (state) {
        conditions.push({
          candidates: { some: { state: { name: { equals: state, mode: "insensitive" } } } },
        });
      }

      return prisma.party.findMany({
        where: conditions.length > 0 ? { AND: conditions } : undefined,
        take: limit,
        orderBy: [{ electionResults: { _count: "desc" } }, { abbreviation: "asc" }],
        select: {
          id: true,
          abbreviation: true,
          name: true,
          isNational: true,
          colorHex: true,
          _count: { select: { candidates: true, electionResults: true } },
        },
      });
    });
  }

  async findById(id: string) {
    return prisma.party.findUnique({
      where: { id },
      select: {
        id: true,
        abbreviation: true,
        name: true,
        isNational: true,
        colorHex: true,
        _count: { select: { candidates: true, electionResults: true } },
      },
    });
  }
}

export const partyRepository = new PartyRepository();
