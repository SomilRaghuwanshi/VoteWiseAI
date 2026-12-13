import { Request, Response } from "express";
import { searchService } from "../services/search.service.js";
import { SearchCategory } from "../repositories/search.repository.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";

function getSingleQueryParam(val: unknown): string | undefined {
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

export class SearchController {
  search = asyncHandler(async (req: Request, res: Response) => {
    const {
      q,
      query,
      category,
      state,
      party,
      constituency,
      education,
      profession,
      page,
      limit,
    } = req.query;

    const searchTerm = getSingleQueryParam(query) ?? getSingleQueryParam(q) ?? "";
    const pageNum = page ? parseInt(String(page), 10) : 1;
    const limitNum = limit ? parseInt(String(limit), 10) : 12;

    const results = await searchService.executeSearch({
      query: searchTerm,
      category: (getSingleQueryParam(category) as SearchCategory | undefined) ?? "All",
      state: getSingleQueryParam(state),
      party: getSingleQueryParam(party),
      constituency: getSingleQueryParam(constituency),
      education: getSingleQueryParam(education),
      profession: getSingleQueryParam(profession),
      page: Number.isNaN(pageNum) ? 1 : pageNum,
      limit: Number.isNaN(limitNum) ? 12 : limitNum,
    });

    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

    sendResponse({
      res,
      message: "Search completed successfully",
      data: results,
    });
  });

  filters = asyncHandler(async (_req: Request, res: Response) => {
    const options = await searchService.getFilterOptions();

    res.setHeader("Cache-Control", "public, max-age=600, stale-while-revalidate=1800");

    sendResponse({
      res,
      message: "Search filter options retrieved successfully",
      data: options,
    });
  });

  suggestions = asyncHandler(async (req: Request, res: Response) => {
    const { q, query, category, state, education, profession, limit } = req.query;
    const searchTerm = getSingleQueryParam(query) ?? getSingleQueryParam(q) ?? "";
    const limitNum = limit ? parseInt(String(limit), 10) : 8;

    const suggestions = await searchService.getSuggestions({
      query: searchTerm,
      category: (getSingleQueryParam(category) as SearchCategory | undefined) ?? "All",
      state: getSingleQueryParam(state),
      education: getSingleQueryParam(education),
      profession: getSingleQueryParam(profession),
      limit: Number.isNaN(limitNum) ? 8 : limitNum,
    });

    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

    sendResponse({
      res,
      message: "Autocomplete suggestions retrieved successfully",
      data: suggestions,
    });
  });
}

export const searchController = new SearchController();
