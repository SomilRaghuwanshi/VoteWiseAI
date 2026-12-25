import { Request, Response } from "express";
import { z } from "zod";
import { config } from "../config/env.js";
import { userWorkspaceService } from "../services/userWorkspace.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

function parseSchema<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw AppError.badRequest(
      parsed.error.issues[0]?.message || "Validation failed",
      parsed.error.flatten()
    );
  }
  return parsed.data;
}

const createWorkspaceSchema = z.object({
  title: z.string().trim().min(1, "Workspace title is required").max(120),
  description: z.string().trim().max(1000).optional(),
  color: z.string().trim().max(32).optional(),
  icon: z.string().trim().max(40).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
});

const updateWorkspaceSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  color: z.string().trim().max(32).optional(),
  icon: z.string().trim().max(40).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  isArchived: z.boolean().optional(),
});

const addWorkspaceItemSchema = z.object({
  itemType: z.enum([
    "CANDIDATE",
    "COMPARISON",
    "BOOKMARK",
    "NOTE",
    "CHART",
    "ANALYTICS",
    "SEARCH",
    "REPORT",
    "AI_CHAT",
  ]),
  entityId: z.string().trim().max(160).optional(),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(240).optional(),
  payload: z.record(z.unknown()).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
});

const upsertBookmarkSchema = z.object({
  entityType: z.enum([
    "CANDIDATE",
    "PARTY",
    "CONSTITUENCY",
    "COMPARISON",
    "CHART",
    "ANALYTICS",
    "REPORT",
  ]),
  entityId: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(240).optional(),
  category: z.string().trim().max(60).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  workspaceId: z.string().uuid().nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const updateBookmarkSchema = z.object({
  category: z.string().trim().max(60).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  workspaceId: z.string().uuid().nullable().optional(),
});

const createCollectionSchema = z.object({
  title: z.string().trim().min(1, "Collection title is required").max(120),
  description: z.string().trim().max(1000).optional(),
  color: z.string().trim().max(32).optional(),
  icon: z.string().trim().max(40).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  workspaceId: z.string().uuid().nullable().optional(),
});

const updateCollectionSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  color: z.string().trim().max(32).optional(),
  icon: z.string().trim().max(40).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  workspaceId: z.string().uuid().nullable().optional(),
});

const addCollectionItemSchema = z.object({
  itemType: z.enum(["BOOKMARK", "CANDIDATE", "COMPARISON", "REPORT"]),
  entityId: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(240).optional(),
  bookmarkId: z.string().uuid().optional(),
  savedComparisonId: z.string().uuid().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const createSavedComparisonSchema = z.object({
  candidateAId: z.string().trim().min(1).max(120),
  candidateBId: z.string().trim().min(1).max(120),
  candidateAName: z.string().trim().min(1).max(160),
  candidateBName: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(4000).optional(),
  workspaceId: z.string().uuid().nullable().optional(),
  snapshot: z.record(z.unknown()).optional(),
});

const updateSavedComparisonSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
  workspaceId: z.string().uuid().nullable().optional(),
});

const createNoteSchema = z.object({
  title: z.string().trim().max(200).default("Research Note"),
  content: z.string().max(50000),
  candidateId: z.string().trim().max(120).nullable().optional(),
  candidateName: z.string().trim().max(160).nullable().optional(),
  workspaceId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  isPinned: z.boolean().optional(),
});

const updateNoteSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(50000).optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  isPinned: z.boolean().optional(),
  workspaceId: z.string().uuid().nullable().optional(),
  skipActivity: z.boolean().optional(),
});

const recordSearchSchema = z.object({
  query: z.string().max(200).default(""),
  category: z.string().max(40).optional(),
  filters: z.record(z.unknown()).optional(),
  resultsCount: z.number().int().min(0).optional(),
});

const recordRecentViewSchema = z.object({
  entityType: z.enum(["CANDIDATE", "COMPARISON", "PARTY", "CONSTITUENCY", "ANALYTICS"]),
  entityId: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(240).optional(),
  metadata: z.record(z.unknown()).optional(),
});

const recordDownloadSchema = z.object({
  exportType: z.enum(["PDF_REPORT", "ANALYTICS_EXPORT", "COMPARISON_EXPORT", "CSV_EXPORT"]),
  title: z.string().trim().min(1).max(200),
  fileName: z.string().trim().min(1).max(200),
  format: z.enum(["pdf", "csv", "json"]),
  entityId: z.string().trim().max(160).optional(),
  metadata: z.record(z.unknown()).optional(),
});

const updateSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  language: z.string().trim().min(2).max(16).optional(),
  emailNotifications: z.boolean().optional(),
  electionAlerts: z.boolean().optional(),
  defaultState: z.string().trim().max(80).nullable().optional(),
  defaultElectionYear: z.number().int().min(1950).max(2050).nullable().optional(),
  defaultDashboard: z.string().trim().max(40).optional(),
  profilePublic: z.boolean().optional(),
  trackSearchHistory: z.boolean().optional(),
});

export class UserWorkspaceController {
  getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.getDashboard(req.user!.id);
    sendResponse({ res, message: "Dashboard retrieved", data });
  });

  getProfile = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.getProfile(req.user!.id);
    sendResponse({ res, message: "Profile retrieved", data });
  });

  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(z.object({ name: z.string().trim().min(1).max(120) }), req.body);
    const data = await userWorkspaceService.updateProfile(req.user!.id, body);
    sendResponse({ res, message: "Profile updated", data });
  });

  getStatistics = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.getStatistics(req.user!.id);
    sendResponse({ res, message: "Statistics retrieved", data });
  });

  listWorkspaces = asyncHandler(async (req: Request, res: Response) => {
    const { search, archived, sortBy, sortOrder, page, limit } = req.query;
    const data = await userWorkspaceService.listWorkspaces(req.user!.id, {
      search: typeof search === "string" ? search : undefined,
      archived:
        archived === "archived" || archived === "all" || archived === "active"
          ? archived
          : "active",
      sortBy:
        sortBy === "createdAt" || sortBy === "title" || sortBy === "updatedAt"
          ? sortBy
          : "updatedAt",
      sortOrder: sortOrder === "asc" || sortOrder === "desc" ? sortOrder : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 24,
    });
    sendResponse({ res, message: "Workspaces retrieved", data });
  });

  getWorkspaceById = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.getWorkspaceById(req.user!.id, req.params.id);
    sendResponse({ res, message: "Workspace retrieved", data });
  });

  createWorkspace = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(createWorkspaceSchema, req.body);
    const data = await userWorkspaceService.createWorkspace(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Workspace created", data });
  });

  updateWorkspace = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(updateWorkspaceSchema, req.body);
    const data = await userWorkspaceService.updateWorkspace(req.user!.id, req.params.id, body);
    sendResponse({ res, message: "Workspace updated", data });
  });

  duplicateWorkspace = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.duplicateWorkspace(req.user!.id, req.params.id);
    sendResponse({ res, statusCode: 201, message: "Workspace duplicated", data });
  });

  deleteWorkspace = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteWorkspace(req.user!.id, req.params.id);
    sendResponse({ res, message: "Workspace deleted" });
  });

  addWorkspaceItem = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(addWorkspaceItemSchema, req.body);
    const data = await userWorkspaceService.addWorkspaceItem(req.user!.id, req.params.id, body);
    sendResponse({ res, statusCode: 201, message: "Item added to workspace", data });
  });

  removeWorkspaceItem = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.removeWorkspaceItem(
      req.user!.id,
      req.params.id,
      req.params.itemId
    );
    sendResponse({ res, message: "Item removed from workspace" });
  });

  listBookmarks = asyncHandler(async (req: Request, res: Response) => {
    const { entityType, category, workspaceId, search, page, limit } = req.query;
    const data = await userWorkspaceService.listBookmarks(req.user!.id, {
      entityType: typeof entityType === "string" ? entityType : undefined,
      category: typeof category === "string" ? category : undefined,
      workspaceId: typeof workspaceId === "string" ? workspaceId : undefined,
      search: typeof search === "string" ? search : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 24,
    });
    sendResponse({ res, message: "Bookmarks retrieved", data });
  });

  upsertBookmark = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(upsertBookmarkSchema, req.body);
    const data = await userWorkspaceService.upsertBookmark(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Bookmark saved", data });
  });

  updateBookmark = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(updateBookmarkSchema, req.body);
    const data = await userWorkspaceService.updateBookmark(req.user!.id, req.params.id, body);
    sendResponse({ res, message: "Bookmark updated", data });
  });

  deleteBookmark = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteBookmark(req.user!.id, req.params.id);
    sendResponse({ res, message: "Bookmark removed" });
  });

  deleteBookmarkByEntity = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteBookmarkByEntity(
      req.user!.id,
      req.params.entityType,
      req.params.entityId
    );
    sendResponse({ res, message: "Bookmark removed" });
  });

  listCollections = asyncHandler(async (req: Request, res: Response) => {
    const { search, workspaceId, page, limit } = req.query;
    const data = await userWorkspaceService.listCollections(req.user!.id, {
      search: typeof search === "string" ? search : undefined,
      workspaceId: typeof workspaceId === "string" ? workspaceId : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 24,
    });
    sendResponse({ res, message: "Collections retrieved", data });
  });

  getCollectionById = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.getCollectionById(req.user!.id, req.params.id);
    sendResponse({ res, message: "Collection retrieved", data });
  });

  createCollection = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(createCollectionSchema, req.body);
    const data = await userWorkspaceService.createCollection(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Collection created", data });
  });

  updateCollection = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(updateCollectionSchema, req.body);
    const data = await userWorkspaceService.updateCollection(req.user!.id, req.params.id, body);
    sendResponse({ res, message: "Collection updated", data });
  });

  deleteCollection = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteCollection(req.user!.id, req.params.id);
    sendResponse({ res, message: "Collection deleted" });
  });

  addCollectionItem = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(addCollectionItemSchema, req.body);
    const data = await userWorkspaceService.addCollectionItem(req.user!.id, req.params.id, body);
    sendResponse({ res, statusCode: 201, message: "Item added to collection", data });
  });

  removeCollectionItem = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.removeCollectionItem(
      req.user!.id,
      req.params.id,
      req.params.itemId
    );
    sendResponse({ res, message: "Item removed from collection" });
  });

  listSavedComparisons = asyncHandler(async (req: Request, res: Response) => {
    const { workspaceId, search, page, limit } = req.query;
    const data = await userWorkspaceService.listSavedComparisons(req.user!.id, {
      workspaceId: typeof workspaceId === "string" ? workspaceId : undefined,
      search: typeof search === "string" ? search : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 20,
    });
    sendResponse({ res, message: "Saved comparisons retrieved", data });
  });

  createSavedComparison = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(createSavedComparisonSchema, req.body);
    const data = await userWorkspaceService.createSavedComparison(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Comparison saved", data });
  });

  updateSavedComparison = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(updateSavedComparisonSchema, req.body);
    const data = await userWorkspaceService.updateSavedComparison(
      req.user!.id,
      req.params.id,
      body
    );
    sendResponse({ res, message: "Saved comparison updated", data });
  });

  deleteSavedComparison = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteSavedComparison(req.user!.id, req.params.id);
    sendResponse({ res, message: "Saved comparison deleted" });
  });

  listNotes = asyncHandler(async (req: Request, res: Response) => {
    const { candidateId, workspaceId, pinned, search, page, limit } = req.query;
    const data = await userWorkspaceService.listNotes(req.user!.id, {
      candidateId: typeof candidateId === "string" ? candidateId : undefined,
      workspaceId: typeof workspaceId === "string" ? workspaceId : undefined,
      pinned: pinned === "true" ? true : pinned === "false" ? false : undefined,
      search: typeof search === "string" ? search : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 24,
    });
    sendResponse({ res, message: "Notes retrieved", data });
  });

  createNote = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(createNoteSchema, req.body);
    const data = await userWorkspaceService.createNote(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Note created", data });
  });

  updateNote = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(updateNoteSchema, req.body);
    const data = await userWorkspaceService.updateNote(req.user!.id, req.params.id, body);
    sendResponse({ res, message: "Note updated", data });
  });

  deleteNote = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteNote(req.user!.id, req.params.id);
    sendResponse({ res, message: "Note deleted" });
  });

  listSearchHistory = asyncHandler(async (req: Request, res: Response) => {
    const { category, page, limit } = req.query;
    const data = await userWorkspaceService.listSearchHistory(req.user!.id, {
      category: typeof category === "string" ? category : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 20,
    });
    sendResponse({ res, message: "Search history retrieved", data });
  });

  recordSearchHistory = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(recordSearchSchema, req.body);
    const data = await userWorkspaceService.recordSearchHistory(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Search recorded", data });
  });

  deleteSearchHistoryItem = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteSearchHistoryItem(req.user!.id, req.params.id);
    sendResponse({ res, message: "Search history entry deleted" });
  });

  clearSearchHistory = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.clearSearchHistory(req.user!.id);
    sendResponse({ res, message: "Search history cleared" });
  });

  listRecentViews = asyncHandler(async (req: Request, res: Response) => {
    const { entityType, limit } = req.query;
    const data = await userWorkspaceService.listRecentViews(req.user!.id, {
      entityType: typeof entityType === "string" ? entityType : undefined,
      limit: limit ? parseInt(String(limit), 10) : 20,
    });
    sendResponse({ res, message: "Recent views retrieved", data });
  });

  recordRecentView = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(recordRecentViewSchema, req.body);
    const data = await userWorkspaceService.recordRecentView(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Recent view recorded", data });
  });

  listDownloads = asyncHandler(async (req: Request, res: Response) => {
    const { exportType, page, limit } = req.query;
    const data = await userWorkspaceService.listDownloads(req.user!.id, {
      exportType: typeof exportType === "string" ? exportType : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 20,
    });
    sendResponse({ res, message: "Download history retrieved", data });
  });

  recordDownload = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(recordDownloadSchema, req.body);
    const data = await userWorkspaceService.recordDownload(req.user!.id, body);
    sendResponse({ res, statusCode: 201, message: "Download logged", data });
  });

  deleteDownload = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteDownload(req.user!.id, req.params.id);
    sendResponse({ res, message: "Download entry deleted" });
  });

  listActivity = asyncHandler(async (req: Request, res: Response) => {
    const { actionType, page, limit } = req.query;
    const data = await userWorkspaceService.listActivity(req.user!.id, {
      actionType: typeof actionType === "string" ? actionType : undefined,
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 25,
    });
    sendResponse({ res, message: "Activity timeline retrieved", data });
  });

  getSettings = asyncHandler(async (req: Request, res: Response) => {
    const data = await userWorkspaceService.getSettings(req.user!.id);
    sendResponse({ res, message: "Settings retrieved", data });
  });

  updateSettings = asyncHandler(async (req: Request, res: Response) => {
    const body = parseSchema(updateSettingsSchema, req.body);
    const data = await userWorkspaceService.updateSettings(req.user!.id, body);
    sendResponse({ res, message: "Settings updated", data });
  });

  deleteAccount = asyncHandler(async (req: Request, res: Response) => {
    await userWorkspaceService.deleteAccount(req.user!.id);
    const isProd = config.isProduction;
    const sameSite = isProd ? "none" : "lax";
    res.clearCookie("vw_access_token", { httpOnly: true, secure: isProd, sameSite, path: "/" });
    res.clearCookie("vw_refresh_token", { httpOnly: true, secure: isProd, sameSite, path: "/" });
    sendResponse({ res, message: "Account and all associated workspace data deleted" });
  });
}

export const userWorkspaceController = new UserWorkspaceController();
