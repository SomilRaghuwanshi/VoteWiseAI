import { AnalyticsFilter, analyticsRepository } from "../repositories/analytics.repository.js";

export class AnalyticsService {
  async getOverview(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getOverview(filter);
  }

  async getStates(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getStatesAnalytics(filter);
  }

  async getExplorerStates(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getExplorerStatesAnalytics(filter);
  }

  async getStateDetail(filter: AnalyticsFilter = {}) {
    const [overview, explorerRows, parties, trends, constituencies, elections, candidates] =
      await Promise.all([
        analyticsRepository.getOverview(filter),
        analyticsRepository.getExplorerStatesAnalytics(filter),
        analyticsRepository.getPartiesAnalytics({ ...filter, limit: 20 }),
        analyticsRepository.getElectionTrends({ state: filter.state, type: filter.type }),
        analyticsRepository.getConstituenciesAnalytics({ ...filter, limit: 40 }),
        analyticsRepository.getElectionsAnalytics({ state: filter.state, year: filter.year, type: filter.type, limit: 25 }),
        analyticsRepository.getCandidateStatistics({ ...filter, limit: 15 }),
      ]);

    return {
      overview,
      stateMetrics: explorerRows[0] || null,
      parties,
      trends,
      constituencies,
      elections,
      candidates,
    };
  }

  async getParties(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getPartiesAnalytics(filter);
  }

  async getElections(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getElectionsAnalytics(filter);
  }

  async getTrends(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getElectionTrends(filter);
  }

  async getConstituencies(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getConstituenciesAnalytics(filter);
  }

  async getCandidates(filter: AnalyticsFilter = {}) {
    return analyticsRepository.getCandidateStatistics(filter);
  }

  async getDashboard(filter: AnalyticsFilter = {}) {
    const [overview, trends, states, parties, candidates] = await Promise.all([
      analyticsRepository.getOverview(filter),
      analyticsRepository.getElectionTrends(filter),
      analyticsRepository.getStatesAnalytics(filter),
      analyticsRepository.getPartiesAnalytics(filter),
      analyticsRepository.getCandidateStatistics({ ...filter, limit: filter.limit || 10 }),
    ]);

    return {
      overview,
      trends,
      states,
      parties,
      candidates,
    };
  }
}

export const analyticsService = new AnalyticsService();
