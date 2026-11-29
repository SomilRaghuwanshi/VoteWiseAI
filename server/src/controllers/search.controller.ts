import { Request, Response } from "express";
import { searchService } from "../services/search.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

export class SearchController {
  search = asyncHandler(async (req: Request, res: Response) => {
    const { q, query, limit } = req.query;
    const searchTerm = (q as string) || (query as string) || "";
    const limitNum = limit ? parseInt(limit as string, 10) : 10;

    const results = await searchService.executeSearch(searchTerm, limitNum);

    sendResponse({
      res,
      message: "Search completed successfully",
      data: results,
    });
  });

  suggestions = asyncHandler(async (req: Request, res: Response) => {
    const { q, query, limit } = req.query;
    const searchTerm = (q as string) || (query as string) || "";
    const limitNum = limit ? parseInt(limit as string, 10) : 8;

    const suggestions = await searchService.getSuggestions(searchTerm, limitNum);

    sendResponse({
      res,
      message: "Autocomplete suggestions retrieved successfully",
      data: suggestions,
    });
  });
}

export const searchController = new SearchController();
