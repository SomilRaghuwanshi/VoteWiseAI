import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { userWorkspaceController } from "../controllers/userWorkspace.controller.js";

const router = Router();

// All user workspace endpoints require authentication & are strictly scoped to req.user.id
router.use(requireAuth);

// Dashboard, Profile & Statistics
router.get("/dashboard", userWorkspaceController.getDashboard);
router.get("/profile", userWorkspaceController.getProfile);
router.patch("/profile", userWorkspaceController.updateProfile);
router.get("/statistics", userWorkspaceController.getStatistics);

// Workspaces CRUD + Duplication + Items
router.get("/workspaces", userWorkspaceController.listWorkspaces);
router.post("/workspaces", userWorkspaceController.createWorkspace);
router.get("/workspaces/:id", userWorkspaceController.getWorkspaceById);
router.patch("/workspaces/:id", userWorkspaceController.updateWorkspace);
router.post("/workspaces/:id/duplicate", userWorkspaceController.duplicateWorkspace);
router.delete("/workspaces/:id", userWorkspaceController.deleteWorkspace);
router.post("/workspaces/:id/items", userWorkspaceController.addWorkspaceItem);
router.delete("/workspaces/:id/items/:itemId", userWorkspaceController.removeWorkspaceItem);

// Bookmarks CRUD
router.get("/bookmarks", userWorkspaceController.listBookmarks);
router.post("/bookmarks", userWorkspaceController.upsertBookmark);
router.patch("/bookmarks/:id", userWorkspaceController.updateBookmark);
router.delete("/bookmarks/entity/:entityType/:entityId", userWorkspaceController.deleteBookmarkByEntity);
router.delete("/bookmarks/:id", userWorkspaceController.deleteBookmark);

// Collections CRUD + Items
router.get("/collections", userWorkspaceController.listCollections);
router.post("/collections", userWorkspaceController.createCollection);
router.get("/collections/:id", userWorkspaceController.getCollectionById);
router.patch("/collections/:id", userWorkspaceController.updateCollection);
router.delete("/collections/:id", userWorkspaceController.deleteCollection);
router.post("/collections/:id/items", userWorkspaceController.addCollectionItem);
router.delete("/collections/:id/items/:itemId", userWorkspaceController.removeCollectionItem);

// Saved Comparisons CRUD
router.get("/saved-comparisons", userWorkspaceController.listSavedComparisons);
router.post("/saved-comparisons", userWorkspaceController.createSavedComparison);
router.patch("/saved-comparisons/:id", userWorkspaceController.updateSavedComparison);
router.delete("/saved-comparisons/:id", userWorkspaceController.deleteSavedComparison);

// Private Notes CRUD
router.get("/notes", userWorkspaceController.listNotes);
router.post("/notes", userWorkspaceController.createNote);
router.patch("/notes/:id", userWorkspaceController.updateNote);
router.delete("/notes/:id", userWorkspaceController.deleteNote);

// Search History
router.get("/search-history", userWorkspaceController.listSearchHistory);
router.post("/search-history", userWorkspaceController.recordSearchHistory);
router.delete("/search-history/:id", userWorkspaceController.deleteSearchHistoryItem);
router.delete("/search-history", userWorkspaceController.clearSearchHistory);

// Recent Views
router.get("/recent-views", userWorkspaceController.listRecentViews);
router.post("/recent-views", userWorkspaceController.recordRecentView);

// Download History
router.get("/downloads", userWorkspaceController.listDownloads);
router.post("/downloads", userWorkspaceController.recordDownload);
router.delete("/downloads/:id", userWorkspaceController.deleteDownload);

// Activity Timeline
router.get("/activity", userWorkspaceController.listActivity);

// Settings & Account Deletion
router.get("/settings", userWorkspaceController.getSettings);
router.patch("/settings", userWorkspaceController.updateSettings);
router.delete("/settings/account", userWorkspaceController.deleteAccount);

export default router;
