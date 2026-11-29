import { constituencyRepository } from "../repositories/constituency.repository.js";
import { AppError } from "../utils/appError.js";

export class ConstituencyService {
  async getConstituencies(filter: { state?: string; search?: string } = {}) {
    return constituencyRepository.findAll(filter);
  }

  async getConstituencyById(id: string) {
    const constituency = await constituencyRepository.findById(id);
    if (!constituency) {
      throw AppError.notFound(`Constituency with id '${id}' not found`);
    }
    return constituency;
  }
}

export const constituencyService = new ConstituencyService();
