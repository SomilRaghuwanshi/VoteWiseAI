import dotenv from "dotenv";

dotenv.config();

const env = process.env.NODE_ENV || "development";

export const config = {
  env,
  nodeEnv: env,
  port: parseInt(process.env.PORT || "5000", 10),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL || "",
  logLevel: process.env.LOG_LEVEL || "dev",
  isProduction: env === "production",
  isDevelopment: env === "development",
};
