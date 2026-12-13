import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { notFoundHandler } from "./middlewares/notFound.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { sendResponse } from "./utils/apiResponse.js";

export const createApp = (): Application => {
  const app: Application = express();

  const envOrigins = (config.clientUrl || "")
    .split(",")
    .map((u) => u.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const allowedOrigins = new Set([
    "https://votewise-somil.vercel.app",
    "https://vote-wise-ai-ten.vercel.app",
    "https://vote-wise-go00b9usc-somil21.vercel.app",
    ...envOrigins,
  ]);

  const isAllowedOrigin = (origin: string): boolean => {
    const normalized = origin.trim().replace(/\/+$/, "");
    if (allowedOrigins.has(normalized)) return true;
    if (/^https:\/\/vote-?wise[a-z0-9-]*\.vercel\.app$/i.test(normalized)) return true;
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) return true;
    return false;
  };

  // Security Middlewares
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || isAllowedOrigin(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Not allowed by CORS: ${origin}`));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  // Request Logging
  if (config.nodeEnv !== "test") {
    app.use(morgan(config.nodeEnv === "development" ? "dev" : "combined"));
  }

  // Body Parsing Middlewares
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Root Welcome Endpoint
  app.get("/", (_req: Request, res: Response) => {
    sendResponse({
      res,
      message: "VoteWise AI Backend Running",
      data: {
        version: "1.0.0",
        environment: config.nodeEnv,
        docs: "/api/v1",
      },
    });
  });

  // Health Check Endpoint
  app.get("/health", (_req: Request, res: Response) => {
    sendResponse({
      res,
      message: "Service is healthy",
      data: {
        status: "OK",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
    });
  });

  // API Routing Namespaces (supports both /api and /api/v1)
  app.use("/api", apiRoutes);
  app.use("/api/v1", apiRoutes);

  // 404 Handler
  app.use(notFoundHandler);

  // Global Error Handler
  app.use(errorHandler);

  return app;
};
