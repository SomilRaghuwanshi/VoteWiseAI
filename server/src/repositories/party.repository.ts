import { prisma } from "../config/prisma.js";

export class PartyRepository {
  async findAll(filter: { search?: string; state?: string } = {}) {
    // Scaffold ready for Prisma queries
    return [];
  }

  async findById(id: string) {
    // Scaffold ready for Prisma query
    return null;
  }
}

export const partyRepository = new PartyRepository();
