import { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class AdminController {
  getAnalytics = asyncHandler(async (_req: Request, res: Response) => {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeLast24h,
      activeLast7d,
      activeLast30d,
      totalSessions,
      activeSessions,
      totalWorkspaces,
      totalBookmarks,
      totalSavedComparisons,
      totalSearches,
      totalDownloads,
      users,
      recentSessions,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { lastLogin: { gte: last24h } } }),
      prisma.user.count({ where: { lastLogin: { gte: last7d } } }),
      prisma.user.count({ where: { lastLogin: { gte: last30d } } }),
      prisma.userSession.count(),
      prisma.userSession.count({
        where: { revokedAt: null, expiresAt: { gt: now } },
      }),
      prisma.workspace.count(),
      prisma.bookmark.count(),
      prisma.savedComparison.count(),
      prisma.searchHistory.count(),
      prisma.downloadHistory.count(),
      prisma.user.findMany({
        orderBy: { lastLogin: "desc" },
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          profileImage: true,
          lastLogin: true,
          createdAt: true,
          statistics: {
            select: {
              candidatesViewed: true,
              totalSearches: true,
              sessionCount: true,
              avgSessionMinutes: true,
            },
          },
          _count: {
            select: {
              sessions: true,
              workspaces: true,
              bookmarks: true,
            },
          },
        },
      }),
      prisma.userSession.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          userAgent: true,
          createdAt: true,
          expiresAt: true,
          revokedAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              profileImage: true,
            },
          },
        },
      }),
    ]);

    return sendResponse({
      res,
      message: "Admin login analytics loaded",
      data: {
        summary: {
          totalUsers,
          activeLast24h,
          activeLast7d,
          activeLast30d,
          totalSessions,
          activeSessions,
          totalWorkspaces,
          totalBookmarks,
          totalSavedComparisons,
          totalSearches,
          totalDownloads,
        },
        users,
        recentSessions,
      },
    });
  });
}

export const adminController = new AdminController();
