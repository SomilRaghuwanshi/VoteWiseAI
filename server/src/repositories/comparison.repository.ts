import { candidateRepository } from "./candidate.repository.js";

export class ComparisonRepository {
  async getCandidateData(id: string) {
    return candidateRepository.findById(id);
  }
}

export const comparisonRepository = new ComparisonRepository();
