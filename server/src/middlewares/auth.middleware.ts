import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma.js";
import { config, isAdminEmail } from "../config/env.js";
import { appCache } from "../utils/cache.js";
import { AppError } from "../utils/appError.js";
import { parseCookies, verifyJwt } from "../utils/jwt.js";

export interface AuthenticatedUser {
  id: string;
  googleId: string;
  name: string;
  email: string;
  profileImage: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function extractAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies.vw_access_token || null;
}

async function resolveUserFromToken(token: string): Promise<AuthenticatedUser | null> {
  const payload = verifyJwt(token, config.jwtSecret);
  if (!payload || payload.type !== "access") {
    return null;
  }

  return appCache.getOrSet(`auth:user:${payload.sub}`, 60 * 1000, async () => {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        googleId: true,
        name: true,
        email: true,
        profileImage: true,
      },
    });
    return user;
  });
}

export function invalidateAuthUserCache(userId: string): void {
  appCache.invalidatePrefix(`auth:user:${userId}`);
}

export const requireAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      return next(AppError.unauthorized("Authentication required. Please sign in with Google."));
    }

    const user = await resolveUserFromToken(token);
    if (!user) {
      return next(AppError.unauthorized("Invalid or expired session. Please refresh or sign in again."));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractAccessToken(req);
    if (token) {
      const user = await resolveUserFromToken(token);
      if (user) {
        req.user = user;
      }
    }
    next();
  } catch {
    next();
  }
};

export const requireAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    return next(AppError.unauthorized("Authentication required."));
  }
  if (!isAdminEmail(req.user.email)) {
    return next(AppError.forbidden("Admin privileges are required to view site-wide login analytics."));
  }
  next();
};
