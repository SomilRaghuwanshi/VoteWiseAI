import { searchRepository } from "../repositories/search.repository.js";

export class SearchService {
  async executeSearch(query?: string, limit: number = 8) {
    if (!query || query.trim().length === 0) {
      return {
        query: "",
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
        suggestions: [],
      };
    }

    const trimmed = query.trim();
    const rawResults = await searchRepository.searchAll(trimmed, limit);

    // Build unified autocomplete suggestions matching frontend expectations
    const suggestions: Array<{
      id: string;
      text: string;
      subtext?: string;
      type: "Candidate" | "Party" | "Constituency" | "State";
      candidateId?: string;
    }> = [];

    // Candidates
    for (const c of rawResults.candidates) {
      const party = c.currentParty?.abbreviation || "IND";
      const state = c.state?.name || "India";
      suggestions.push({
        id: `cand-${c.id}`,
        text: c.name,
        subtext: `${party} • ${state}`,
        type: "Candidate",
        candidateId: c.id,
      });
    }

    // Parties
    for (const p of rawResults.parties) {
      suggestions.push({
        id: `party-${p.id}`,
        text: p.name || p.abbreviation,
        subtext: p.abbreviation,
        type: "Party",
      });
    }

    // Constituencies
    for (const con of rawResults.constituencies) {
      suggestions.push({
        id: `const-${con.id}`,
        text: con.name,
        subtext: `${con.level} • ${con.state?.name || "State"}`,
        type: "Constituency",
      });
    }

    // States
    for (const s of rawResults.states) {
      suggestions.push({
        id: `state-${s.id}`,
        text: s.name,
        subtext: s.code || "State",
        type: "State",
      });
    }

    return {
      query: trimmed,
      candidates: rawResults.candidates,
      parties: rawResults.parties,
      constituencies: rawResults.constituencies,
      states: rawResults.states,
      suggestions: suggestions.slice(0, limit),
    };
  }

  async getSuggestions(query?: string, limit: number = 8) {
    const res = await this.executeSearch(query, limit);
    return res.suggestions;
  }
}

export const searchService = new SearchService();
