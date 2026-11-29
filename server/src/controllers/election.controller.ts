import { Request, Response } from "express";
import { electionService } from "../services/election.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class ElectionController {
  getAllElections = asyncHandler(async (req: Request, res: Response) => {
    const { year, state, type } = req.query;
    const elections = await electionService.getElections({
      year: year ? parseInt(year as string, 10) : undefined,
      state: state as string,
      type: type as string,
    });

    sendResponse({
      res,
      message: "Elections retrieved successfully",
      data: elections,
    });
  });

  getElectionById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const election = await electionService.getElectionById(id);

    sendResponse({
      res,
      message: "Election retrieved successfully",
      data: election,
    });
  });
}

export const electionController = new ElectionController();
