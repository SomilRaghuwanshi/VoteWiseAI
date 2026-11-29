import { prisma } from "../config/prisma.js";

export class ComparisonRepository {
  async getCandidateData(id: string) {
    try {
      return await prisma.candidate.findFirst({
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
    } catch {
      return null;
    }
  }
}

export const comparisonRepository = new ComparisonRepository();
