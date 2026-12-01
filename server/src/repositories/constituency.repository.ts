import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { appCache } from "../utils/cache.js";

const CACHE_TTL_MS = 5 * 60 * 1000;

export class ConstituencyRepository {
  async findAll(filter: { state?: string; search?: string; limit?: number } = {}) {
    const state = filter.state?.trim() || "";
    const search = filter.search?.trim() || "";
    const limit = filter.limit ? Math.min(500, Math.max(1, filter.limit)) : 100;
    const cacheKey = `constituencies:list:${state.toLowerCase()}:${search.toLowerCase()}:${limit}`;

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const conditions: Prisma.ConstituencyWhereInput[] = [];
      if (state) {
        conditions.push({ state: { name: { equals: state, mode: "insensitive" } } });
      }
      if (search) {
        conditions.push({ name: { contains: search, mode: "insensitive" } });
      }

      return prisma.constituency.findMany({
        where: conditions.length > 0 ? { AND: conditions } : undefined,
        take: limit,
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          level: true,
          seatNo: true,
          type: true,
          state: { select: { id: true, name: true, code: true } },
          _count: { select: { electionResults: true } },
        },
      });
    });
  }

  async findById(id: string) {
    return prisma.constituency.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        level: true,
        seatNo: true,
        type: true,
        state: { select: { id: true, name: true, code: true } },
        _count: { select: { electionResults: true } },
      },
    });
  }
}

export const constituencyRepository = new ConstituencyRepository();
