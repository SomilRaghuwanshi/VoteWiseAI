import { prisma } from "../config/prisma.js";
import { config, isAdminEmail } from "../config/env.js";
import { AppError } from "../utils/appError.js";
import { generateRandomId, hashToken, signJwt, verifyJwt } from "../utils/jwt.js";
import { invalidateAuthUserCache } from "../middlewares/auth.middleware.js";

interface GoogleTokenInfo {
  sub: string;
  email: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  aud?: string;
  azp?: string;
}

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export interface GoogleAuthInput {
  credential?: string;
  accessToken?: string;
}

async function verifyGooglePayload(input: GoogleAuthInput): Promise<{
  googleId: string;
  email: string;
  name: string;
  profileImage: string | null;
}> {
  if (input.credential) {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(input.credential)}`
    );
    if (!res.ok) {
      throw AppError.unauthorized("Invalid Google ID token.");
    }
    const info = (await res.json()) as GoogleTokenInfo;
    const isVerified = info.email_verified === true || info.email_verified === "true";
    if (!info.sub || !info.email || !isVerified) {
      throw AppError.unauthorized("Google account email must be verified.");
    }
    if (config.googleClientId && info.aud !== config.googleClientId) {
      throw AppError.unauthorized("Google token audience mismatch.");
    }

    return {
      googleId: info.sub,
      email: info.email.toLowerCase().trim(),
      name: (info.name || info.email.split("@")[0] || "VoteWise Researcher").trim(),
      profileImage: info.picture || null,
    };
  }

  if (input.accessToken) {
    if (config.googleClientId) {
      const tokenCheck = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(
          input.accessToken
        )}`
      );
      if (!tokenCheck.ok) {
        throw AppError.unauthorized("Invalid Google OAuth access token.");
      }
      const tokenMeta = (await tokenCheck.json()) as GoogleTokenInfo;
      if (
        tokenMeta.aud !== config.googleClientId &&
        tokenMeta.azp !== config.googleClientId
      ) {
        throw AppError.unauthorized("Google OAuth client mismatch.");
      }
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${input.accessToken}` },
    });
    if (!userInfoRes.ok) {
      throw AppError.unauthorized("Unable to verify Google account profile.");
    }
    const info = (await userInfoRes.json()) as GoogleUserInfo;
    if (!info.sub || !info.email || info.email_verified === false) {
      throw AppError.unauthorized("Verified Google email is required.");
    }

    return {
      googleId: info.sub,
      email: info.email.toLowerCase().trim(),
      name: (info.name || info.email.split("@")[0] || "VoteWise Researcher").trim(),
      profileImage: info.picture || null,
    };
  }

  throw AppError.badRequest("Google credential or accessToken is required.");
}

export class AuthService {
  private issueTokens(user: { id: string; email: string }) {
    const accessToken = signJwt(
      { sub: user.id, email: user.email, type: "access" },
      config.jwtSecret,
      config.accessTokenTtlSec
    );
    const refreshToken = signJwt(
      { sub: user.id, email: user.email, type: "refresh", jti: generateRandomId() },
      config.jwtRefreshSecret,
      config.refreshTokenTtlDays * 24 * 60 * 60
    );
    return { accessToken, refreshToken };
  }

  async loginWithGoogle(input: GoogleAuthInput, userAgent?: string) {
    const googleProfile = await verifyGooglePayload(input);
    const now = new Date();

    const existingByGoogle = await prisma.user.findUnique({
      where: { googleId: googleProfile.googleId },
    });
    const existingByEmail = existingByGoogle
      ? null
      : await prisma.user.findUnique({
          where: { email: googleProfile.email },
        });

    const user = existingByGoogle
      ? await prisma.user.update({
          where: { id: existingByGoogle.id },
          data: {
            name: googleProfile.name,
            email: googleProfile.email,
            profileImage: googleProfile.profileImage ?? existingByGoogle.profileImage,
            lastLogin: now,
          },
        })
      : existingByEmail
      ? await prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            googleId: googleProfile.googleId,
            name: googleProfile.name,
            profileImage: googleProfile.profileImage ?? existingByEmail.profileImage,
            lastLogin: now,
          },
        })
      : await prisma.user.create({
          data: {
            googleId: googleProfile.googleId,
            name: googleProfile.name,
            email: googleProfile.email,
            profileImage: googleProfile.profileImage,
            lastLogin: now,
            preferences: { create: {} },
            statistics: { create: {} },
          },
        });

    // Ensure preferences & statistics exist for legacy accounts
    const [preferences] = await Promise.all([
      prisma.userPreference.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      }),
      prisma.userStatistic.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      }),
    ]);

    const { accessToken, refreshToken } = this.issueTokens(user);
    const expiresAt = new Date(Date.now() + config.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

    await prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        userAgent: userAgent?.slice(0, 250) || null,
        expiresAt,
      },
    });

    invalidateAuthUserCache(user.id);

    return {
      user: {
        id: user.id,
        googleId: user.googleId,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
        isAdmin: isAdminEmail(user.email),
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
      preferences,
      accessToken,
      refreshToken,
    };
  }

  async refreshSession(rawRefreshToken: string, userAgent?: string) {
    if (!rawRefreshToken) {
      throw AppError.unauthorized("Refresh token is missing.");
    }

    const decoded = verifyJwt(rawRefreshToken, config.jwtRefreshSecret);
    if (!decoded || decoded.type !== "refresh") {
      throw AppError.unauthorized("Invalid or expired refresh token.");
    }

    const tokenHash = hashToken(rawRefreshToken);
    const session = await prisma.userSession.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            preferences: true,
          },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw AppError.unauthorized("Session has expired or been revoked.");
    }

    const { accessToken, refreshToken: nextRefreshToken } = this.issueTokens(session.user);
    const nextExpiresAt = new Date(
      Date.now() + config.refreshTokenTtlDays * 24 * 60 * 60 * 1000
    );

    await prisma.$transaction([
      prisma.userSession.update({
        where: { id: session.id },
        data: {
          tokenHash: hashToken(nextRefreshToken),
          userAgent: userAgent?.slice(0, 250) || session.userAgent,
          expiresAt: nextExpiresAt,
        },
      }),
      prisma.user.update({
        where: { id: session.user.id },
        data: { lastLogin: new Date() },
      }),
    ]);

    const preferences =
      session.user.preferences ||
      (await prisma.userPreference.upsert({
        where: { userId: session.user.id },
        update: {},
        create: { userId: session.user.id },
      }));

    invalidateAuthUserCache(session.user.id);

    return {
      user: {
        id: session.user.id,
        googleId: session.user.googleId,
        name: session.user.name,
        email: session.user.email,
        profileImage: session.user.profileImage,
        isAdmin: isAdminEmail(session.user.email),
        createdAt: session.user.createdAt,
        lastLogin: new Date(),
      },
      preferences,
      accessToken,
      refreshToken: nextRefreshToken,
    };
  }

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.userSession.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        preferences: true,
        statistics: true,
      },
    });
    if (!user) {
      throw AppError.notFound("Authenticated user not found.");
    }
    return {
      user: {
        id: user.id,
        googleId: user.googleId,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage,
        isAdmin: isAdminEmail(user.email),
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
      preferences: user.preferences,
      statistics: user.statistics,
    };
  }

  async recordSessionPing(userId: string, durationMinutes: number) {
    const clamped = Math.max(0.1, Math.min(240, durationMinutes));
    const current = await prisma.userStatistic.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });

    const nextCount = current.sessionCount + 1;
    const nextAvg = Number(
      (((current.avgSessionMinutes * current.sessionCount) + clamped) / nextCount).toFixed(1)
    );

    return prisma.userStatistic.update({
      where: { userId },
      data: {
        sessionCount: nextCount,
        avgSessionMinutes: nextAvg,
      },
    });
  }
}

export const authService = new AuthService();
