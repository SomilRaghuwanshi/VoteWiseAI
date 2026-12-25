export interface AuthUser {
  id: string;
  googleId: string;
  name: string;
  email: string;
  profileImage: string | null;
  isAdmin?: boolean;
  createdAt: string;
  lastLogin: string;
}

export interface UserPreference {
  id: string;
  userId: string;
  theme: "light" | "dark" | "system";
  language: string;
  emailNotifications: boolean;
  electionAlerts: boolean;
  defaultState: string | null;
  defaultElectionYear: number | null;
  defaultDashboard: string;
  profilePublic: boolean;
  trackSearchHistory: boolean;
  updatedAt: string;
}

export interface UserStatistic {
  id: string;
  userId: string;
  totalSearches: number;
  candidatesViewed: number;
  totalBookmarks: number;
  totalComparisons: number;
  totalWorkspaces: number;
  totalCollections: number;
  totalReports: number;
  totalNotes: number;
  avgSessionMinutes: number;
  sessionCount: number;
  favoriteState: string | null;
  favoriteParty: string | null;
  favoriteConstituency: string | null;
  mostViewedCandidateId: string | null;
  mostViewedCandidateName: string | null;
  updatedAt: string;
}

export interface AuthSessionPayload {
  user: AuthUser;
  preferences: UserPreference;
  accessToken: string;
  refreshToken: string;
}

export type WorkspaceItemType =
  | "CANDIDATE"
  | "COMPARISON"
  | "BOOKMARK"
  | "NOTE"
  | "CHART"
  | "ANALYTICS"
  | "SEARCH"
  | "REPORT"
  | "AI_CHAT";

export interface WorkspaceItem {
  id: string;
  workspaceId: string;
  userId: string;
  itemType: WorkspaceItemType;
  entityId: string | null;
  title: string;
  subtitle: string | null;
  payload: Record<string, unknown> | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  color: string;
  icon: string;
  tags: string[];
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    items: number;
    bookmarks: number;
    notes: number;
    savedComparisons: number;
    collections?: number;
  };
}

export type BookmarkEntityType =
  | "CANDIDATE"
  | "PARTY"
  | "CONSTITUENCY"
  | "COMPARISON"
  | "CHART"
  | "ANALYTICS"
  | "REPORT";

export interface BookmarkItem {
  id: string;
  userId: string;
  workspaceId: string | null;
  entityType: BookmarkEntityType;
  entityId: string;
  title: string;
  subtitle: string | null;
  category: string;
  tags: string[];
  metadata: Record<string, unknown> | null;
  createdAt: string;
  workspace?: { id: string; title: string; color: string } | null;
}

export interface SearchHistoryItem {
  id: string;
  userId: string;
  query: string;
  category: string;
  filters: Record<string, unknown> | null;
  resultsCount: number;
  createdAt: string;
}

export type RecentViewEntityType =
  | "CANDIDATE"
  | "COMPARISON"
  | "PARTY"
  | "CONSTITUENCY"
  | "ANALYTICS";

export interface RecentViewItem {
  id: string;
  userId: string;
  entityType: RecentViewEntityType;
  entityId: string;
  title: string;
  subtitle: string | null;
  metadata: Record<string, unknown> | null;
  viewedAt: string;
}

export interface CollectionItemEntry {
  id: string;
  collectionId: string;
  userId: string;
  itemType: "BOOKMARK" | "CANDIDATE" | "COMPARISON" | "REPORT";
  entityId: string;
  title: string;
  subtitle: string | null;
  bookmarkId: string | null;
  savedComparisonId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface Collection {
  id: string;
  userId: string;
  workspaceId: string | null;
  title: string;
  description: string | null;
  color: string;
  icon: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  workspace?: { id: string; title: string; color?: string } | null;
  items?: CollectionItemEntry[];
  _count?: { items: number };
}

export interface SavedComparison {
  id: string;
  userId: string;
  workspaceId: string | null;
  candidateAId: string;
  candidateBId: string;
  candidateAName: string;
  candidateBName: string;
  title: string;
  description: string | null;
  notes: string | null;
  snapshot: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  workspace?: { id: string; title: string; color: string } | null;
}

export interface NoteItem {
  id: string;
  userId: string;
  workspaceId: string | null;
  candidateId: string | null;
  candidateName: string | null;
  title: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  workspace?: { id: string; title: string; color: string } | null;
}

export interface ActivityItem {
  id: string;
  userId: string;
  actionType: string;
  entityType: string | null;
  entityId: string | null;
  title: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface DownloadHistoryItem {
  id: string;
  userId: string;
  exportType: "PDF_REPORT" | "ANALYTICS_EXPORT" | "COMPARISON_EXPORT" | "CSV_EXPORT";
  title: string;
  fileName: string;
  format: "pdf" | "csv" | "json";
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface WorkspaceDetail extends Workspace {
  items: WorkspaceItem[];
  bookmarks: BookmarkItem[];
  savedComparisons: SavedComparison[];
  notes: NoteItem[];
  collections: Collection[];
}

export interface DashboardData {
  statistics: UserStatistic;
  recentViews: RecentViewItem[];
  recentSearches: SearchHistoryItem[];
  recentActivity: ActivityItem[];
  workspaces: Workspace[];
  recentBookmarks: BookmarkItem[];
  recentComparisons: SavedComparison[];
  unreadNotifications: number;
}

export interface ProfileData {
  user: AuthUser;
  statistics: UserStatistic;
  workspaces: Workspace[];
  bookmarks: BookmarkItem[];
  comparisons: SavedComparison[];
  recentSearches: SearchHistoryItem[];
  recentActivity: ActivityItem[];
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  profileImage: string | null;
  lastLogin: string;
  createdAt: string;
  statistics: {
    candidatesViewed: number;
    totalSearches: number;
    sessionCount: number;
    avgSessionMinutes: number;
  } | null;
  _count: {
    sessions: number;
    workspaces: number;
    bookmarks: number;
  };
}

export interface AdminSessionRow {
  id: string;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    profileImage: string | null;
  };
}

export interface AdminAnalyticsData {
  summary: {
    totalUsers: number;
    activeLast24h: number;
    activeLast7d: number;
    activeLast30d: number;
    totalSessions: number;
    activeSessions: number;
    totalWorkspaces: number;
    totalBookmarks: number;
    totalSavedComparisons: number;
    totalSearches: number;
    totalDownloads: number;
  };
  users: AdminUserRow[];
  recentSessions: AdminSessionRow[];
}
