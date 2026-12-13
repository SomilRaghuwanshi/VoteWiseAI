import { Request, Response } from "express";
import { comparisonService } from "../services/comparison.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class ComparisonController {
  compareCandidates = asyncHandler(async (req: Request, res: Response) => {
    const { id1, id2, a, b, candidateA, candidateB } = req.query;

    const firstId = (id1 as string) || (a as string) || (candidateA as string);
    const secondId = (id2 as string) || (b as string) || (candidateB as string);

    const comparisonData = await comparisonService.compareCandidates(firstId, secondId);

    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");

    sendResponse({
      res,
      message: "Candidate comparison generated successfully",
      data: comparisonData,
    });
  });
}

export const comparisonController = new ComparisonController();
