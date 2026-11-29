import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";
import { config } from "../config/env.js";
import { logger } from "../utils/logger.js";

/**
 * Global centralized error-handling middleware.
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message || "Internal server error";
  const details = err instanceof AppError ? err.details : undefined;

  logger.error(`[${req.method}] ${req.originalUrl} - ${statusCode} - ${message}`);

  if (statusCode === 500 && config.isDevelopment) {
    logger.error(err.stack || "No stack trace available");
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details !== undefined && { details }),
    ...(config.isDevelopment && { stack: err.stack }),
    timestamp: new Date().toISOString(),
  });
};
