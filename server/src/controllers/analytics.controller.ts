import { Request, Response } from "express";
import { analyticsService } from "../services/analytics.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class AnalyticsController {
  getOverview = asyncHandler(async (_req: Request, res: Response) => {
    const stats = await analyticsService.getOverview();

    sendResponse({
      res,
      message: "Overview statistics retrieved successfully",
      data: stats,
    });
  });

  getStates = asyncHandler(async (_req: Request, res: Response) => {
    const states = await analyticsService.getStates();

    sendResponse({
      res,
      message: "States analytics retrieved successfully",
      data: states,
    });
  });

  getParties = asyncHandler(async (_req: Request, res: Response) => {
    const parties = await analyticsService.getParties();

    sendResponse({
      res,
      message: "Parties analytics retrieved successfully",
      data: parties,
    });
  });

  getElections = asyncHandler(async (_req: Request, res: Response) => {
    const elections = await analyticsService.getElections();

    sendResponse({
      res,
      message: "Elections analytics retrieved successfully",
      data: elections,
    });
  });
}

export const analyticsController = new AnalyticsController();
