import { partyRepository } from "../repositories/party.repository.js";
import { AppError } from "../utils/appError.js";

export class PartyService {
  async getParties(filter: { search?: string; state?: string } = {}) {
    return partyRepository.findAll(filter);
  }

  async getPartyById(id: string) {
    const party = await partyRepository.findById(id);
    if (!party) {
      throw AppError.notFound(`Party with id '${id}' not found`);
    }
    return party;
  }
}

export const partyService = new PartyService();
