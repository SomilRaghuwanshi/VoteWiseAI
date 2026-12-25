import { Request, Response } from "express";
import { AnalyticsFilter } from "../repositories/analytics.repository.js";
import { analyticsService } from "../services/analytics.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

function getStringParam(val: unknown): string | undefined {
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function getIntParam(val: unknown): number | undefined {
  if (val === undefined || val === null || val === "") return undefined;
  const parsed = parseInt(String(val), 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function parseAnalyticsFilter(query: Request["query"]): AnalyticsFilter {
  return {
    state: getStringParam(query.state),
    party: getStringParam(query.party),
    year: getIntParam(query.year),
    fromYear: getIntParam(query.fromYear),
    toYear: getIntParam(query.toYear),
    type: getStringParam(query.type),
    constituency: getStringParam(query.constituency),
    level: getStringParam(query.level),
    search: getStringParam(query.search) ?? getStringParam(query.q),
    limit: getIntParam(query.limit),
    page: getIntParam(query.page),
  };
}

export class AnalyticsController {
  getOverview = asyncHandler(async (req: Request, res: Response) => {
    const stats = await analyticsService.getOverview(parseAnalyticsFilter(req.query));
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");

    sendResponse({
      res,
      message: "Overview statistics retrieved successfully",
      data: stats,
    });
  });

  getStates = asyncHandler(async (req: Request, res: Response) => {
    const states = await analyticsService.getStates(parseAnalyticsFilter(req.query));
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");

    sendResponse({
      res,
      message: "States analytics retrieved successfully",
      data: states,
    });
  });

  getExplorerStates = asyncHandler(async (req: Request, res: Response) => {
    const states = await analyticsService.getExplorerStates(parseAnalyticsFilter(req.query));
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");

    sendResponse({
      res,
      message: "Election Explorer state metrics retrieved successfully",
      data: states,
    });
  });

  getStateDetail = asyncHandler(async (req: Request, res: Response) => {
    const detail = await analyticsService.getStateDetail(parseAnalyticsFilter(req.query));
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");

    sendResponse({
      res,
      message: "State dashboard analytics retrieved successfully",
      data: detail,
    });
  });

  getParties = asyncHandler(async (req: Request, res: Response) => {
    const parties = await analyticsService.getParties(parseAnalyticsFilter(req.query));

    sendResponse({
      res,
      message: "Parties analytics retrieved successfully",
      data: parties,
    });
  });

  getElections = asyncHandler(async (req: Request, res: Response) => {
    const elections = await analyticsService.getElections(parseAnalyticsFilter(req.query));

    sendResponse({
      res,
      message: "Elections analytics retrieved successfully",
      data: elections,
    });
  });

  getTrends = asyncHandler(async (req: Request, res: Response) => {
    const trends = await analyticsService.getTrends(parseAnalyticsFilter(req.query));

    sendResponse({
      res,
      message: "Election trends retrieved successfully",
      data: trends,
    });
  });

  getConstituencies = asyncHandler(async (req: Request, res: Response) => {
    const constituencies = await analyticsService.getConstituencies(
      parseAnalyticsFilter(req.query)
    );

    sendResponse({
      res,
      message: "Constituencies analytics retrieved successfully",
      data: constituencies,
    });
  });

  getCandidates = asyncHandler(async (req: Request, res: Response) => {
    const candidates = await analyticsService.getCandidates(parseAnalyticsFilter(req.query));

    sendResponse({
      res,
      message: "Candidate analytics retrieved successfully",
      data: candidates,
    });
  });

  getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const dashboard = await analyticsService.getDashboard(parseAnalyticsFilter(req.query));

    sendResponse({
      res,
      message: "Dashboard analytics retrieved successfully",
      data: dashboard,
    });
  });
}

export const analyticsController = new AnalyticsController();
