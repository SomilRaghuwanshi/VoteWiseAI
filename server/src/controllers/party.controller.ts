import { Request, Response } from "express";
import { partyService } from "../services/party.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class PartyController {
  getAllParties = asyncHandler(async (req: Request, res: Response) => {
    const { search, state } = req.query;
    const parties = await partyService.getParties({
      search: search as string,
      state: state as string,
    });

    sendResponse({
      res,
      message: "Parties retrieved successfully",
      data: parties,
    });
  });

  getPartyById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const party = await partyService.getPartyById(id);

    sendResponse({
      res,
      message: "Party retrieved successfully",
      data: party,
    });
  });
}

export const partyController = new PartyController();
