import { Request, Response } from "express";
import { constituencyService } from "../services/constituency.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class ConstituencyController {
  getAllConstituencies = asyncHandler(async (req: Request, res: Response) => {
    const { state, search } = req.query;
    const constituencies = await constituencyService.getConstituencies({
      state: state as string,
      search: search as string,
    });

    sendResponse({
      res,
      message: "Constituencies retrieved successfully",
      data: constituencies,
    });
  });

  getConstituencyById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const constituency = await constituencyService.getConstituencyById(id);

    sendResponse({
      res,
      message: "Constituency retrieved successfully",
      data: constituency,
    });
  });
}

export const constituencyController = new ConstituencyController();
