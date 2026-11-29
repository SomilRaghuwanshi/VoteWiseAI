import { electionRepository } from "../repositories/election.repository.js";
import { AppError } from "../utils/appError.js";

export class ElectionService {
  async getElections(filter: { year?: number; state?: string; type?: string } = {}) {
    return electionRepository.findAll(filter);
  }

  async getElectionById(id: string) {
    const election = await electionRepository.findById(id);
    if (!election) {
      throw AppError.notFound(`Election with id '${id}' not found`);
    }
    return election;
  }
}

export const electionService = new ElectionService();
