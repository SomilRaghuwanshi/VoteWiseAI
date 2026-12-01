import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { appCache } from "../utils/cache.js";

const CACHE_TTL_MS = 5 * 60 * 1000;

export class ElectionRepository {
  async findAll(filter: { year?: number; state?: string; type?: string; limit?: number } = {}) {
    const year = filter.year && !Number.isNaN(filter.year) ? filter.year : undefined;
    const state = filter.state?.trim() || "";
    const type = filter.type?.trim() || "";
    const limit = filter.limit ? Math.min(500, Math.max(1, filter.limit)) : 100;
    const cacheKey = `elections:list:${year ?? ""}:${state.toLowerCase()}:${type.toLowerCase()}:${limit}`;

    return appCache.getOrSet(cacheKey, CACHE_TTL_MS, async () => {
      const conditions: Prisma.ElectionWhereInput[] = [];
      if (year !== undefined) conditions.push({ year });
      if (type) conditions.push({ type: { equals: type, mode: "insensitive" } });
      if (state) conditions.push({ state: { name: { equals: state, mode: "insensitive" } } });

      return prisma.election.findMany({
        where: conditions.length > 0 ? { AND: conditions } : undefined,
        take: limit,
        orderBy: [{ year: "desc" }, { type: "asc" }],
        select: {
          id: true,
          year: true,
          month: true,
          type: true,
          assemblyNo: true,
          pollNo: true,
          state: { select: { id: true, name: true, code: true } },
          _count: { select: { electionResults: true } },
        },
      });
    });
  }

  async findById(id: string) {
    return prisma.election.findUnique({
      where: { id },
      select: {
        id: true,
        year: true,
        month: true,
        type: true,
        assemblyNo: true,
        pollNo: true,
        state: { select: { id: true, name: true, code: true } },
        _count: { select: { electionResults: true } },
      },
    });
  }
}

export const electionRepository = new ElectionRepository();
