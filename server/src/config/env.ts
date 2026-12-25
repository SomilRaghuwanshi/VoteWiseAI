import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config();

const env = process.env.NODE_ENV || "development";

function deriveFallbackSecret(purpose: string): string {
  const seed = process.env.DATABASE_URL || "votewise-local-dev-seed";
  return crypto.createHmac("sha256", seed).update(`votewise:${purpose}`).digest("hex");
}

const DEFAULT_ADMIN_EMAILS = [
  "somilraghuwanshi29@gmail.com",
  "25bcs175@ietdavv.edu.in",
];

function parseAdminEmails(raw?: string): string[] {
  const configured = (raw || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ADMIN_EMAILS, ...configured]));
}

export const config = {
  env,
  nodeEnv: env,
  port: parseInt(process.env.PORT || "5000", 10),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL || "",
  logLevel: process.env.LOG_LEVEL || "dev",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  geminiTimeoutMs: parseInt(process.env.GEMINI_TIMEOUT_MS || "25000", 10),
  googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
  adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS),
  jwtSecret: (process.env.JWT_SECRET || "").trim() || deriveFallbackSecret("access"),
  jwtRefreshSecret:
    (process.env.JWT_REFRESH_SECRET || "").trim() || deriveFallbackSecret("refresh"),
  accessTokenTtlSec: 15 * 60,
  refreshTokenTtlDays: 30,
  isProduction: env === "production",
  isDevelopment: env === "development",
};

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return config.adminEmails.includes(email.trim().toLowerCase());
}
