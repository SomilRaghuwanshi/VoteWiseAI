import { prisma } from "../config/prisma.js";

export class SearchRepository {
  async searchAll(query: string, limit: number = 8) {
    if (!query || query.trim().length === 0) {
      return {
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
      };
    }

    const term = query.trim();

    try {
      const [candidates, parties, constituencies, states] = await Promise.all([
        prisma.candidate.findMany({
          where: {
            OR: [
              { name: { contains: term, mode: "insensitive" } },
              { normalizedName: { contains: term.toLowerCase(), mode: "insensitive" } },
            ],
          },
          take: limit,
          select: {
            id: true,
            name: true,
            currentParty: { select: { abbreviation: true, name: true } },
            state: { select: { name: true } },
          },
        }),
        prisma.party.findMany({
          where: {
            OR: [
              { name: { contains: term, mode: "insensitive" } },
              { abbreviation: { contains: term, mode: "insensitive" } },
            ],
          },
          take: limit,
          select: {
            id: true,
            abbreviation: true,
            name: true,
          },
        }),
        prisma.constituency.findMany({
          where: {
            name: { contains: term, mode: "insensitive" },
          },
          take: limit,
          select: {
            id: true,
            name: true,
            level: true,
            state: { select: { name: true } },
          },
        }),
        prisma.state.findMany({
          where: {
            name: { contains: term, mode: "insensitive" },
          },
          take: limit,
          select: {
            id: true,
            name: true,
            code: true,
          },
        }),
      ]);

      return {
        candidates,
        parties,
        constituencies,
        states,
      };
    } catch {
      return {
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
      };
    }
  }
}

export const searchRepository = new SearchRepository();
