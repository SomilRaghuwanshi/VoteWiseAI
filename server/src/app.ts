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

  const allowedOrigins = Array.from(
    new Set(
      [
        "https://vote-wise-ai-ten.vercel.app",
        "https://vote-wise-go00b9usc-somil21.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        config.clientUrl,
      ].filter(Boolean)
    )
  );

  // Security Middlewares
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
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
