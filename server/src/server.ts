import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { disconnectPrisma } from "./config/prisma.js";
import { candidateService } from "./services/candidate.service.js";
import { searchRepository } from "./repositories/search.repository.js";
import { analyticsRepository } from "./repositories/analytics.repository.js";

const app = createApp();

function warmInitialCaches(): void {
  if (config.nodeEnv === "test") return;

  void Promise.allSettled([
    searchRepository.getFilterOptions(),
    candidateService.getCandidates({ page: 1, limit: 6 }),
    candidateService.getCandidates({ page: 1, limit: 25 }),
    analyticsRepository.getOverview(),
    analyticsRepository.getStatesAnalytics({ year: 2019 }),
    analyticsRepository.getExplorerStatesAnalytics({ year: 2019 }),
    analyticsRepository.getExplorerStatesAnalytics({}),
  ]).then((results) => {
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed > 0) {
      logger.warn(`Cache warm-up completed with ${failed} skipped task(s).`);
    } else {
      logger.info("Initial candidate & search caches warmed.");
    }
  });
}

const server = app.listen(config.port, () => {
  logger.info(`VoteWise AI Server listening on port ${config.port}`);
  logger.info(`Environment: ${config.nodeEnv}`);
  logger.info(`Base URL: http://localhost:${config.port}`);
  logger.info(`Health check: http://localhost:${config.port}/health`);
  logger.info(`API v1: http://localhost:${config.port}/api/v1`);
  warmInitialCaches();
});

// Graceful Shutdown Handling
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} signal received: closing HTTP server and database connections...`);
  server.close(async () => {
    logger.info("HTTP server closed.");
    await disconnectPrisma();
    process.exit(0);
  });

  // Force shutdown after timeout if connections refuse to close
  setTimeout(() => {
    logger.error("Could not close connections in time, forcefully shutting down");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

process.on("unhandledRejection", (reason: Error | unknown) => {
  logger.error("Unhandled Rejection detected:", reason);
});

process.on("uncaughtException", (error: Error) => {
  logger.error("Uncaught Exception detected:", error);
  process.exit(1);
});
