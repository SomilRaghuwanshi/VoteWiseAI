import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { disconnectPrisma } from "./config/prisma.js";

const app = createApp();

const server = app.listen(config.port, () => {
  logger.info(`VoteWise AI Server listening on port ${config.port}`);
  logger.info(`Environment: ${config.nodeEnv}`);
  logger.info(`Base URL: http://localhost:${config.port}`);
  logger.info(`Health check: http://localhost:${config.port}/health`);
  logger.info(`API v1: http://localhost:${config.port}/api/v1`);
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
