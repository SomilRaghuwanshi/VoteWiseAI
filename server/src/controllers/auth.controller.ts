import { Request, Response } from "express";
import { z } from "zod";
import { config } from "../config/env.js";
import { authService } from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";
import { parseCookies } from "../utils/jwt.js";

const googleLoginSchema = z
  .object({
    credential: z.string().min(10).optional(),
    accessToken: z.string().min(10).optional(),
  })
  .refine((v) => Boolean(v.credential || v.accessToken), {
    message: "Google credential or accessToken is required",
  });

const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

const sessionPingSchema = z.object({
  durationMinutes: z.number().min(0.1).max(240),
});

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const isProd = config.isProduction;
  const sameSite = isProd ? "none" : "lax";

  res.cookie("vw_access_token", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    maxAge: config.accessTokenTtlSec * 1000,
    path: "/",
  });

  res.cookie("vw_refresh_token", refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    maxAge: config.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function clearAuthCookies(res: Response) {
  const isProd = config.isProduction;
  const sameSite = isProd ? "none" : "lax";
  res.clearCookie("vw_access_token", { httpOnly: true, secure: isProd, sameSite, path: "/" });
  res.clearCookie("vw_refresh_token", { httpOnly: true, secure: isProd, sameSite, path: "/" });
}

export class AuthController {
  googleLogin = asyncHandler(async (req: Request, res: Response) => {
    const parsed = googleLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest(parsed.error.issues[0]?.message || "Invalid Google auth payload");
    }

    const result = await authService.loginWithGoogle(
      parsed.data,
      req.headers["user-agent"]
    );
    setAuthCookies(res, result.accessToken, result.refreshToken);

    sendResponse({
      res,
      message: "Signed in with Google successfully",
      data: result,
    });
  });

  refresh = asyncHandler(async (req: Request, res: Response) => {
    const parsed = refreshSchema.safeParse(req.body || {});
    const cookies = parseCookies(req.headers.cookie);
    const rawRefreshToken =
      (parsed.success ? parsed.data.refreshToken : undefined) || cookies.vw_refresh_token;

    if (!rawRefreshToken) {
      throw AppError.unauthorized("No active session found.");
    }

    const result = await authService.refreshSession(
      rawRefreshToken,
      req.headers["user-agent"]
    );
    setAuthCookies(res, result.accessToken, result.refreshToken);

    sendResponse({
      res,
      message: "Session refreshed",
      data: result,
    });
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const cookies = parseCookies(req.headers.cookie);
    const rawRefreshToken =
      (typeof req.body?.refreshToken === "string" ? req.body.refreshToken : undefined) ||
      cookies.vw_refresh_token;

    await authService.logout(rawRefreshToken);
    clearAuthCookies(res);

    sendResponse({
      res,
      message: "Logged out successfully",
    });
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.getCurrentUser(req.user!.id);
    sendResponse({
      res,
      message: "Authenticated user retrieved",
      data,
    });
  });

  sessionPing = asyncHandler(async (req: Request, res: Response) => {
    const parsed = sessionPingSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest("Invalid session duration");
    }
    const stats = await authService.recordSessionPing(req.user!.id, parsed.data.durationMinutes);
    sendResponse({
      res,
      message: "Session statistics updated",
      data: stats,
    });
  });
}

export const authController = new AuthController();
