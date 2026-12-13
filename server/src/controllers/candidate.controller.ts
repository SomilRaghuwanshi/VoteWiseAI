import { Request, Response } from "express";
import { candidateService } from "../services/candidate.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class CandidateController {
  getAllCandidates = asyncHandler(async (req: Request, res: Response) => {
    const { page, limit, search, q, party, state, constituency, sortBy, sortOrder } = req.query;

    const candidatesData = await candidateService.getCandidates({
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 20,
      search: (search as string) || (q as string) || undefined,
      party: (party as string) || undefined,
      state: (state as string) || undefined,
      constituency: (constituency as string) || undefined,
      sortBy: (sortBy as "name" | "votes" | "year" | "createdAt") || undefined,
      sortOrder: (sortOrder as "asc" | "desc") || undefined,
    });

    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");

    sendResponse({
      res,
      message: "Candidates retrieved successfully",
      data: candidatesData,
    });
  });

  getCandidateById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const candidate = await candidateService.getCandidateById(id);

    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");

    sendResponse({
      res,
      message: "Candidate profile retrieved successfully",
      data: candidate,
    });
  });
}

export const candidateController = new CandidateController();
