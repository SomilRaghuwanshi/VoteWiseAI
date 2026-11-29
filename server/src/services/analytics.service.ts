import { analyticsRepository } from "../repositories/analytics.repository.js";

export class AnalyticsService {
  async getOverview() {
    return analyticsRepository.getOverview();
  }

  async getStates() {
    return analyticsRepository.getStatesAnalytics();
  }

  async getParties() {
    return analyticsRepository.getPartiesAnalytics();
  }

  async getElections() {
    return analyticsRepository.getElectionsAnalytics();
  }
}

export const analyticsService = new AnalyticsService();
