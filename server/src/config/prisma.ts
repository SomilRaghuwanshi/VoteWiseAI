import { PrismaClient } from "@prisma/client";
import { config } from "./env.js";
import { logger } from "../utils/logger.js";

// Singleton Prisma client instance
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

let prismaInstance: PrismaClient;

try {
  prismaInstance =
    globalForPrisma.prisma ||
    new PrismaClient({
      log: config.isDevelopment ? ["warn", "error"] : ["error"],
    });

  if (!config.isProduction) {
    globalForPrisma.prisma = prismaInstance;
  }
} catch (error) {
  logger.warn("Prisma Client initialization deferred until database migration");
  prismaInstance = {} as unknown as PrismaClient;
}

export const prisma = prismaInstance;

export async function disconnectPrisma(): Promise<void> {
  if (prisma && typeof (prisma as unknown as { $disconnect?: () => Promise<void> }).$disconnect === "function") {
    await prisma.$disconnect();
  }
}

export default prisma;
