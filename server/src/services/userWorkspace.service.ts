import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { invalidateAuthUserCache } from "../middlewares/auth.middleware.js";

function toJsonInput(val: unknown): Prisma.InputJsonValue | undefined {
  if (val === undefined || val === null) return undefined;
  return val as Prisma.InputJsonValue;
}

function buildPagination(page = 1, limit = 20) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}

export class UserWorkspaceService {
  private async verifyWorkspaceOwnership(userId: string, workspaceId: string) {
    const ws = await prisma.workspace.findFirst({
      where: { id: workspaceId, userId },
    });
    if (!ws) {
      throw AppError.notFound("Research workspace not found.");
    }
    return ws;
  }

  private async verifyCollectionOwnership(userId: string, collectionId: string) {
    const col = await prisma.collection.findFirst({
      where: { id: collectionId, userId },
    });
    if (!col) {
      throw AppError.notFound("Collection not found.");
    }
    return col;
  }

  private async logActivity(params: {
    userId: string;
    actionType: string;
    entityType?: string;
    entityId?: string;
    title: string;
    description?: string;
    metadata?: Record<string, unknown>;
  }) {
    await prisma.activity.create({
      data: {
        userId: params.userId,
        actionType: params.actionType,
        entityType: params.entityType || null,
        entityId: params.entityId || null,
        title: params.title,
        description: params.description || null,
        metadata: toJsonInput(params.metadata),
      },
    });
  }

  async computeAndSyncStatistics(userId: string) {
    const [
      totalSearches,
      candidatesViewed,
      totalBookmarks,
      totalComparisons,
      totalWorkspaces,
      totalCollections,
      totalReports,
      totalNotes,
      existingStats,
      candidateActivities,
      recentViews,
    ] = await Promise.all([
      prisma.searchHistory.count({ where: { userId } }),
      prisma.recentView.count({ where: { userId, entityType: "CANDIDATE" } }),
      prisma.bookmark.count({ where: { userId } }),
      prisma.savedComparison.count({ where: { userId } }),
      prisma.workspace.count({ where: { userId, isArchived: false } }),
      prisma.collection.count({ where: { userId } }),
      prisma.downloadHistory.count({ where: { userId } }),
      prisma.note.count({ where: { userId } }),
      prisma.userStatistic.findUnique({ where: { userId } }),
      prisma.activity.findMany({
        where: { userId, actionType: "VIEWED_CANDIDATE" },
        orderBy: { createdAt: "desc" },
        take: 150,
        select: { entityId: true, title: true, metadata: true },
      }),
      prisma.recentView.findMany({
        where: { userId },
        orderBy: { viewedAt: "desc" },
        take: 60,
        select: { entityType: true, entityId: true, title: true, metadata: true },
      }),
    ]);

    const stateCounts = new Map<string, number>();
    const partyCounts = new Map<string, number>();
    const constituencyCounts = new Map<string, number>();
    const candidateViewCounts = new Map<string, { name: string; count: number }>();

    const tallyMetadata = (meta: unknown, entityType?: string, entityId?: string | null, title?: string) => {
      if (meta && typeof meta === "object") {
        const m = meta as Record<string, unknown>;
        if (typeof m.state === "string" && m.state.trim() && m.state !== "India") {
          stateCounts.set(m.state.trim(), (stateCounts.get(m.state.trim()) || 0) + 1);
        }
        if (typeof m.party === "string" && m.party.trim() && m.party !== "IND") {
          partyCounts.set(m.party.trim(), (partyCounts.get(m.party.trim()) || 0) + 1);
        }
        if (typeof m.partyShort === "string" && m.partyShort.trim() && m.partyShort !== "IND") {
          partyCounts.set(m.partyShort.trim(), (partyCounts.get(m.partyShort.trim()) || 0) + 1);
        }
        if (typeof m.constituency === "string" && m.constituency.trim()) {
          constituencyCounts.set(
            m.constituency.trim(),
            (constituencyCounts.get(m.constituency.trim()) || 0) + 1
          );
        }
      }
      if (entityType === "CANDIDATE" && entityId && title) {
        const prev = candidateViewCounts.get(entityId);
        candidateViewCounts.set(entityId, {
          name: title,
          count: (prev?.count || 0) + 1,
        });
      }
    };

    for (const act of candidateActivities) {
      tallyMetadata(act.metadata, "CANDIDATE", act.entityId, act.title);
    }
    for (const rv of recentViews) {
      tallyMetadata(rv.metadata, rv.entityType, rv.entityId, rv.title);
    }

    const pickTop = (map: Map<string, number>): string | null => {
      let bestKey: string | null = null;
      let bestVal = 0;
      for (const [k, v] of map.entries()) {
        if (v > bestVal) {
          bestVal = v;
          bestKey = k;
        }
      }
      return bestKey;
    };

    let mostViewedCandidateId: string | null = null;
    let mostViewedCandidateName: string | null = null;
    let maxCandCount = 0;
    for (const [id, info] of candidateViewCounts.entries()) {
      if (info.count > maxCandCount) {
        maxCandCount = info.count;
        mostViewedCandidateId = id;
        mostViewedCandidateName = info.name;
      }
    }

    const favoriteState = pickTop(stateCounts);
    const favoriteParty = pickTop(partyCounts);
    const favoriteConstituency = pickTop(constituencyCounts);

    return prisma.userStatistic.upsert({
      where: { userId },
      update: {
        totalSearches,
        candidatesViewed,
        totalBookmarks,
        totalComparisons,
        totalWorkspaces,
        totalCollections,
        totalReports,
        totalNotes,
        favoriteState,
        favoriteParty,
        favoriteConstituency,
        mostViewedCandidateId,
        mostViewedCandidateName,
      },
      create: {
        userId,
        totalSearches,
        candidatesViewed,
        totalBookmarks,
        totalComparisons,
        totalWorkspaces,
        totalCollections,
        totalReports,
        totalNotes,
        avgSessionMinutes: existingStats?.avgSessionMinutes ?? 0,
        sessionCount: existingStats?.sessionCount ?? 0,
        favoriteState,
        favoriteParty,
        favoriteConstituency,
        mostViewedCandidateId,
        mostViewedCandidateName,
      },
    });
  }

  // ===========================================================================
  // DASHBOARD, PROFILE & STATISTICS
  // ===========================================================================

  async getDashboard(userId: string) {
    const [
      statistics,
      recentViews,
      recentSearches,
      recentActivity,
      workspaces,
      recentBookmarks,
      recentComparisons,
      unreadNotifications,
    ] = await Promise.all([
      this.computeAndSyncStatistics(userId),
      prisma.recentView.findMany({
        where: { userId },
        orderBy: { viewedAt: "desc" },
        take: 6,
      }),
      prisma.searchHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.activity.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.workspace.findMany({
        where: { userId, isArchived: false },
        orderBy: { updatedAt: "desc" },
        take: 4,
        include: {
          _count: {
            select: { items: true, bookmarks: true, notes: true, savedComparisons: true },
          },
        },
      }),
      prisma.bookmark.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.savedComparison.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      statistics,
      recentViews,
      recentSearches,
      recentActivity,
      workspaces,
      recentBookmarks,
      recentComparisons,
      unreadNotifications,
    };
  }

  async getProfile(userId: string) {
    const [user, statistics, workspaces, bookmarks, comparisons, recentSearches, recentActivity] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            googleId: true,
            name: true,
            email: true,
            profileImage: true,
            createdAt: true,
            lastLogin: true,
          },
        }),
        this.computeAndSyncStatistics(userId),
        prisma.workspace.findMany({
          where: { userId, isArchived: false },
          orderBy: { updatedAt: "desc" },
          take: 6,
          include: {
            _count: { select: { items: true, bookmarks: true, notes: true, savedComparisons: true } },
          },
        }),
        prisma.bookmark.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
        prisma.savedComparison.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 6,
        }),
        prisma.searchHistory.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
        prisma.activity.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

    if (!user) throw AppError.notFound("User profile not found.");

    return {
      user,
      statistics,
      workspaces,
      bookmarks,
      comparisons,
      recentSearches,
      recentActivity,
    };
  }

  async updateProfile(userId: string, data: { name?: string }) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name ? { name: data.name.trim() } : {}),
      },
      select: {
        id: true,
        googleId: true,
        name: true,
        email: true,
        profileImage: true,
        createdAt: true,
        lastLogin: true,
      },
    });
    invalidateAuthUserCache(userId);
    return updated;
  }

  async getStatistics(userId: string) {
    const [statistics, actionBreakdown, entityBreakdown] = await Promise.all([
      this.computeAndSyncStatistics(userId),
      prisma.activity.groupBy({
        by: ["actionType"],
        where: { userId },
        _count: { id: true },
      }),
      prisma.bookmark.groupBy({
        by: ["entityType"],
        where: { userId },
        _count: { id: true },
      }),
    ]);

    return {
      statistics,
      actionBreakdown: actionBreakdown.map((a) => ({
        actionType: a.actionType,
        count: a._count.id,
      })),
      bookmarkBreakdown: entityBreakdown.map((b) => ({
        entityType: b.entityType,
        count: b._count.id,
      })),
    };
  }

  // ===========================================================================
  // WORKSPACES CRUD
  // ===========================================================================

  async listWorkspaces(
    userId: string,
    params: {
      search?: string;
      archived?: "active" | "archived" | "all";
      sortBy?: "updatedAt" | "createdAt" | "title";
      sortOrder?: "asc" | "desc";
      page?: number;
      limit?: number;
    }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 24);
    const where: Prisma.WorkspaceWhereInput = { userId };

    if (params.archived === "archived") {
      where.isArchived = true;
    } else if (params.archived !== "all") {
      where.isArchived = false;
    }

    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { tags: { has: q } },
      ];
    }

    const sortField = params.sortBy || "updatedAt";
    const sortDir = params.sortOrder || (sortField === "title" ? "asc" : "desc");

    const [total, workspaces] = await Promise.all([
      prisma.workspace.count({ where }),
      prisma.workspace.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortDir },
        include: {
          _count: {
            select: {
              items: true,
              bookmarks: true,
              notes: true,
              savedComparisons: true,
              collections: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      workspaces,
    };
  }

  async getWorkspaceById(userId: string, workspaceId: string) {
    const workspace = await prisma.workspace.findFirst({
      where: { id: workspaceId, userId },
      include: {
        items: { orderBy: { createdAt: "desc" } },
        bookmarks: { orderBy: { createdAt: "desc" } },
        savedComparisons: { orderBy: { createdAt: "desc" } },
        notes: { orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }] },
        collections: {
          orderBy: { updatedAt: "desc" },
          include: { _count: { select: { items: true } } },
        },
        aiHistories: { orderBy: { updatedAt: "desc" }, take: 20 },
        _count: {
          select: { items: true, bookmarks: true, notes: true, savedComparisons: true },
        },
      },
    });
    if (!workspace) {
      throw AppError.notFound("Research workspace not found.");
    }
    return workspace;
  }

  async createWorkspace(
    userId: string,
    data: {
      title: string;
      description?: string;
      color?: string;
      icon?: string;
      tags?: string[];
    }
  ) {
    const workspace = await prisma.workspace.create({
      data: {
        userId,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        color: data.color || "#4C2FE5",
        icon: data.icon || "FolderKanban",
        tags: (data.tags || []).map((t) => t.trim()).filter(Boolean),
      },
      include: {
        _count: {
          select: { items: true, bookmarks: true, notes: true, savedComparisons: true, collections: true },
        },
      },
    });

    await this.logActivity({
      userId,
      actionType: "CREATED_WORKSPACE",
      entityType: "WORKSPACE",
      entityId: workspace.id,
      title: `Created workspace "${workspace.title}"`,
      description: workspace.description || undefined,
    });

    return workspace;
  }

  async updateWorkspace(
    userId: string,
    workspaceId: string,
    data: {
      title?: string;
      description?: string | null;
      color?: string;
      icon?: string;
      tags?: string[];
      isArchived?: boolean;
    }
  ) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);

    return prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() } : {}),
        ...(data.description !== undefined
          ? { description: data.description?.trim() || null }
          : {}),
        ...(data.color !== undefined ? { color: data.color } : {}),
        ...(data.icon !== undefined ? { icon: data.icon } : {}),
        ...(data.tags !== undefined
          ? { tags: data.tags.map((t) => t.trim()).filter(Boolean) }
          : {}),
        ...(data.isArchived !== undefined ? { isArchived: data.isArchived } : {}),
      },
      include: {
        _count: {
          select: { items: true, bookmarks: true, notes: true, savedComparisons: true, collections: true },
        },
      },
    });
  }

  async duplicateWorkspace(userId: string, workspaceId: string) {
    const source = await prisma.workspace.findFirst({
      where: { id: workspaceId, userId },
      include: { items: true, notes: true },
    });
    if (!source) {
      throw AppError.notFound("Research workspace not found.");
    }

    const duplicated = await prisma.$transaction(async (tx) => {
      const created = await tx.workspace.create({
        data: {
          userId,
          title: `${source.title} (Copy)`,
          description: source.description,
          color: source.color,
          icon: source.icon,
          tags: source.tags,
          isArchived: false,
        },
      });

      if (source.items.length > 0) {
        await tx.workspaceItem.createMany({
          data: source.items.map((item) => ({
            workspaceId: created.id,
            userId,
            itemType: item.itemType,
            entityId: item.entityId,
            title: item.title,
            subtitle: item.subtitle,
            payload: toJsonInput(item.payload),
            tags: item.tags,
          })),
        });
      }

      if (source.notes.length > 0) {
        await tx.note.createMany({
          data: source.notes.map((note) => ({
            userId,
            workspaceId: created.id,
            candidateId: note.candidateId,
            candidateName: note.candidateName,
            title: note.title,
            content: note.content,
            tags: note.tags,
            isPinned: note.isPinned,
          })),
        });
      }

      return tx.workspace.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          _count: {
            select: { items: true, bookmarks: true, notes: true, savedComparisons: true, collections: true },
          },
        },
      });
    });

    await this.logActivity({
      userId,
      actionType: "CREATED_WORKSPACE",
      entityType: "WORKSPACE",
      entityId: duplicated.id,
      title: `Duplicated workspace "${source.title}"`,
    });

    return duplicated;
  }

  async deleteWorkspace(userId: string, workspaceId: string) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);
    await prisma.workspace.delete({ where: { id: workspaceId } });
  }

  async addWorkspaceItem(
    userId: string,
    workspaceId: string,
    data: {
      itemType: string;
      entityId?: string;
      title: string;
      subtitle?: string;
      payload?: Record<string, unknown>;
      tags?: string[];
    }
  ) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);

    const item = await prisma.workspaceItem.create({
      data: {
        workspaceId,
        userId,
        itemType: data.itemType,
        entityId: data.entityId || null,
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        payload: toJsonInput(data.payload),
        tags: (data.tags || []).map((t) => t.trim()).filter(Boolean),
      },
    });

    await prisma.workspace.update({
      where: { id: workspaceId },
      data: { updatedAt: new Date() },
    });

    return item;
  }

  async removeWorkspaceItem(userId: string, workspaceId: string, itemId: string) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);
    const deleted = await prisma.workspaceItem.deleteMany({
      where: { id: itemId, workspaceId, userId },
    });
    if (deleted.count === 0) {
      throw AppError.notFound("Workspace item not found.");
    }
  }

  // ===========================================================================
  // BOOKMARKS CRUD
  // ===========================================================================

  async listBookmarks(
    userId: string,
    params: {
      entityType?: string;
      category?: string;
      workspaceId?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 24);
    const where: Prisma.BookmarkWhereInput = { userId };

    if (params.entityType && params.entityType !== "ALL") {
      where.entityType = params.entityType;
    }
    if (params.category?.trim() && params.category !== "All") {
      where.category = { equals: params.category.trim(), mode: "insensitive" };
    }
    if (params.workspaceId) {
      where.workspaceId = params.workspaceId;
    }
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { subtitle: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { tags: { has: q } },
      ];
    }

    const [total, bookmarks] = await Promise.all([
      prisma.bookmark.count({ where }),
      prisma.bookmark.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          workspace: { select: { id: true, title: true, color: true } },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      bookmarks,
    };
  }

  async upsertBookmark(
    userId: string,
    data: {
      entityType: string;
      entityId: string;
      title: string;
      subtitle?: string;
      category?: string;
      tags?: string[];
      workspaceId?: string | null;
      metadata?: Record<string, unknown>;
    }
  ) {
    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    const existing = await prisma.bookmark.findUnique({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType: data.entityType,
          entityId: data.entityId,
        },
      },
    });

    const bookmark = await prisma.bookmark.upsert({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType: data.entityType,
          entityId: data.entityId,
        },
      },
      update: {
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        category: data.category?.trim() || existing?.category || "General",
        tags:
          data.tags !== undefined
            ? data.tags.map((t) => t.trim()).filter(Boolean)
            : existing?.tags || [],
        workspaceId:
          data.workspaceId !== undefined ? data.workspaceId : existing?.workspaceId ?? null,
        metadata: toJsonInput(data.metadata) ?? toJsonInput(existing?.metadata),
      },
      create: {
        userId,
        entityType: data.entityType,
        entityId: data.entityId,
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        category: data.category?.trim() || "General",
        tags: (data.tags || []).map((t) => t.trim()).filter(Boolean),
        workspaceId: data.workspaceId || null,
        metadata: toJsonInput(data.metadata),
      },
      include: {
        workspace: { select: { id: true, title: true, color: true } },
      },
    });

    if (!existing) {
      await this.logActivity({
        userId,
        actionType: "BOOKMARKED",
        entityType: data.entityType,
        entityId: data.entityId,
        title: `Bookmarked ${data.title}`,
        description: data.category || data.entityType,
        metadata: data.metadata,
      });
    }

    return bookmark;
  }

  async updateBookmark(
    userId: string,
    bookmarkId: string,
    data: { category?: string; tags?: string[]; workspaceId?: string | null }
  ) {
    const existing = await prisma.bookmark.findFirst({
      where: { id: bookmarkId, userId },
    });
    if (!existing) throw AppError.notFound("Bookmark not found.");

    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    return prisma.bookmark.update({
      where: { id: bookmarkId },
      data: {
        ...(data.category !== undefined ? { category: data.category.trim() || "General" } : {}),
        ...(data.tags !== undefined
          ? { tags: data.tags.map((t) => t.trim()).filter(Boolean) }
          : {}),
        ...(data.workspaceId !== undefined ? { workspaceId: data.workspaceId } : {}),
      },
      include: {
        workspace: { select: { id: true, title: true, color: true } },
      },
    });
  }

  async deleteBookmark(userId: string, bookmarkId: string) {
    const deleted = await prisma.bookmark.deleteMany({
      where: { id: bookmarkId, userId },
    });
    if (deleted.count === 0) {
      throw AppError.notFound("Bookmark not found.");
    }
  }

  async deleteBookmarkByEntity(userId: string, entityType: string, entityId: string) {
    await prisma.bookmark.deleteMany({
      where: { userId, entityType, entityId },
    });
  }

  // ===========================================================================
  // COLLECTIONS CRUD
  // ===========================================================================

  async listCollections(
    userId: string,
    params: { search?: string; workspaceId?: string; page?: number; limit?: number }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 24);
    const where: Prisma.CollectionWhereInput = { userId };

    if (params.workspaceId) where.workspaceId = params.workspaceId;
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { tags: { has: q } },
      ];
    }

    const [total, collections] = await Promise.all([
      prisma.collection.count({ where }),
      prisma.collection.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
        include: {
          workspace: { select: { id: true, title: true } },
          items: { orderBy: { createdAt: "desc" }, take: 4 },
          _count: { select: { items: true } },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      collections,
    };
  }

  async getCollectionById(userId: string, collectionId: string) {
    const collection = await prisma.collection.findFirst({
      where: { id: collectionId, userId },
      include: {
        workspace: { select: { id: true, title: true, color: true } },
        items: { orderBy: { createdAt: "desc" } },
        _count: { select: { items: true } },
      },
    });
    if (!collection) throw AppError.notFound("Collection not found.");
    return collection;
  }

  async createCollection(
    userId: string,
    data: {
      title: string;
      description?: string;
      color?: string;
      icon?: string;
      tags?: string[];
      workspaceId?: string | null;
    }
  ) {
    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    const collection = await prisma.collection.create({
      data: {
        userId,
        workspaceId: data.workspaceId || null,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        color: data.color || "#6D4EFF",
        icon: data.icon || "Layers",
        tags: (data.tags || []).map((t) => t.trim()).filter(Boolean),
      },
      include: {
        _count: { select: { items: true } },
      },
    });

    await this.logActivity({
      userId,
      actionType: "CREATED_COLLECTION",
      entityType: "COLLECTION",
      entityId: collection.id,
      title: `Created collection "${collection.title}"`,
    });

    return collection;
  }

  async updateCollection(
    userId: string,
    collectionId: string,
    data: {
      title?: string;
      description?: string | null;
      color?: string;
      icon?: string;
      tags?: string[];
      workspaceId?: string | null;
    }
  ) {
    await this.verifyCollectionOwnership(userId, collectionId);
    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    return prisma.collection.update({
      where: { id: collectionId },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() } : {}),
        ...(data.description !== undefined
          ? { description: data.description?.trim() || null }
          : {}),
        ...(data.color !== undefined ? { color: data.color } : {}),
        ...(data.icon !== undefined ? { icon: data.icon } : {}),
        ...(data.tags !== undefined
          ? { tags: data.tags.map((t) => t.trim()).filter(Boolean) }
          : {}),
        ...(data.workspaceId !== undefined ? { workspaceId: data.workspaceId } : {}),
      },
      include: {
        _count: { select: { items: true } },
      },
    });
  }

  async deleteCollection(userId: string, collectionId: string) {
    await this.verifyCollectionOwnership(userId, collectionId);
    await prisma.collection.delete({ where: { id: collectionId } });
  }

  async addCollectionItem(
    userId: string,
    collectionId: string,
    data: {
      itemType: string;
      entityId: string;
      title: string;
      subtitle?: string;
      bookmarkId?: string;
      savedComparisonId?: string;
      metadata?: Record<string, unknown>;
    }
  ) {
    await this.verifyCollectionOwnership(userId, collectionId);

    const item = await prisma.collectionItem.upsert({
      where: {
        collectionId_itemType_entityId: {
          collectionId,
          itemType: data.itemType,
          entityId: data.entityId,
        },
      },
      update: {
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        metadata: toJsonInput(data.metadata),
      },
      create: {
        collectionId,
        userId,
        itemType: data.itemType,
        entityId: data.entityId,
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        bookmarkId: data.bookmarkId || null,
        savedComparisonId: data.savedComparisonId || null,
        metadata: toJsonInput(data.metadata),
      },
    });

    await prisma.collection.update({
      where: { id: collectionId },
      data: { updatedAt: new Date() },
    });

    return item;
  }

  async removeCollectionItem(userId: string, collectionId: string, itemId: string) {
    await this.verifyCollectionOwnership(userId, collectionId);
    const deleted = await prisma.collectionItem.deleteMany({
      where: { id: itemId, collectionId, userId },
    });
    if (deleted.count === 0) throw AppError.notFound("Collection item not found.");
  }

  // ===========================================================================
  // SAVED COMPARISONS CRUD
  // ===========================================================================

  async listSavedComparisons(
    userId: string,
    params: { workspaceId?: string; search?: string; page?: number; limit?: number }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 20);
    const where: Prisma.SavedComparisonWhereInput = { userId };

    if (params.workspaceId) where.workspaceId = params.workspaceId;
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { candidateAName: { contains: q, mode: "insensitive" } },
        { candidateBName: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, comparisons] = await Promise.all([
      prisma.savedComparison.count({ where }),
      prisma.savedComparison.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          workspace: { select: { id: true, title: true, color: true } },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      comparisons,
    };
  }

  async createSavedComparison(
    userId: string,
    data: {
      candidateAId: string;
      candidateBId: string;
      candidateAName: string;
      candidateBName: string;
      title: string;
      description?: string;
      notes?: string;
      workspaceId?: string | null;
      snapshot?: Record<string, unknown>;
    }
  ) {
    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    const comparison = await prisma.savedComparison.create({
      data: {
        userId,
        workspaceId: data.workspaceId || null,
        candidateAId: data.candidateAId,
        candidateBId: data.candidateBId,
        candidateAName: data.candidateAName,
        candidateBName: data.candidateBName,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        notes: data.notes?.trim() || null,
        snapshot: toJsonInput(data.snapshot),
      },
      include: {
        workspace: { select: { id: true, title: true, color: true } },
      },
    });

    await this.logActivity({
      userId,
      actionType: "SAVED_COMPARISON",
      entityType: "COMPARISON",
      entityId: comparison.id,
      title: `Saved comparison "${comparison.title}"`,
      description: `${comparison.candidateAName} vs ${comparison.candidateBName}`,
    });

    return comparison;
  }

  async updateSavedComparison(
    userId: string,
    id: string,
    data: { title?: string; description?: string | null; notes?: string | null; workspaceId?: string | null }
  ) {
    const existing = await prisma.savedComparison.findFirst({ where: { id, userId } });
    if (!existing) throw AppError.notFound("Saved comparison not found.");

    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    return prisma.savedComparison.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() } : {}),
        ...(data.description !== undefined
          ? { description: data.description?.trim() || null }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes?.trim() || null } : {}),
        ...(data.workspaceId !== undefined ? { workspaceId: data.workspaceId } : {}),
      },
    });
  }

  async deleteSavedComparison(userId: string, id: string) {
    const deleted = await prisma.savedComparison.deleteMany({
      where: { id, userId },
    });
    if (deleted.count === 0) throw AppError.notFound("Saved comparison not found.");
  }

  // ===========================================================================
  // PRIVATE NOTES CRUD (Markdown + Autosave + Pin + Tags)
  // ===========================================================================

  async listNotes(
    userId: string,
    params: {
      candidateId?: string;
      workspaceId?: string;
      pinned?: boolean;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 24);
    const where: Prisma.NoteWhereInput = { userId };

    if (params.candidateId) where.candidateId = params.candidateId;
    if (params.workspaceId) where.workspaceId = params.workspaceId;
    if (params.pinned !== undefined) where.isPinned = params.pinned;
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { content: { contains: q, mode: "insensitive" } },
        { candidateName: { contains: q, mode: "insensitive" } },
        { tags: { has: q } },
      ];
    }

    const [total, notes] = await Promise.all([
      prisma.note.count({ where }),
      prisma.note.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
        include: {
          workspace: { select: { id: true, title: true, color: true } },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      notes,
    };
  }

  async createNote(
    userId: string,
    data: {
      title: string;
      content: string;
      candidateId?: string | null;
      candidateName?: string | null;
      workspaceId?: string | null;
      tags?: string[];
      isPinned?: boolean;
    }
  ) {
    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    const note = await prisma.note.create({
      data: {
        userId,
        workspaceId: data.workspaceId || null,
        candidateId: data.candidateId || null,
        candidateName: data.candidateName || null,
        title: data.title.trim() || "Untitled Note",
        content: data.content,
        tags: (data.tags || []).map((t) => t.trim()).filter(Boolean),
        isPinned: Boolean(data.isPinned),
      },
      include: {
        workspace: { select: { id: true, title: true, color: true } },
      },
    });

    await this.logActivity({
      userId,
      actionType: "UPDATED_NOTES",
      entityType: data.candidateId ? "CANDIDATE" : "NOTE",
      entityId: data.candidateId || note.id,
      title: `Created note "${note.title}"`,
      description: data.candidateName || undefined,
    });

    return note;
  }

  async updateNote(
    userId: string,
    id: string,
    data: {
      title?: string;
      content?: string;
      tags?: string[];
      isPinned?: boolean;
      workspaceId?: string | null;
      skipActivity?: boolean;
    }
  ) {
    const existing = await prisma.note.findFirst({ where: { id, userId } });
    if (!existing) throw AppError.notFound("Note not found.");

    if (data.workspaceId) {
      await this.verifyWorkspaceOwnership(userId, data.workspaceId);
    }

    const note = await prisma.note.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() || "Untitled Note" } : {}),
        ...(data.content !== undefined ? { content: data.content } : {}),
        ...(data.tags !== undefined
          ? { tags: data.tags.map((t) => t.trim()).filter(Boolean) }
          : {}),
        ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
        ...(data.workspaceId !== undefined ? { workspaceId: data.workspaceId } : {}),
      },
      include: {
        workspace: { select: { id: true, title: true, color: true } },
      },
    });

    if (!data.skipActivity) {
      await this.logActivity({
        userId,
        actionType: "UPDATED_NOTES",
        entityType: existing.candidateId ? "CANDIDATE" : "NOTE",
        entityId: existing.candidateId || note.id,
        title: `Updated note "${note.title}"`,
        description: existing.candidateName || undefined,
      });
    }

    return note;
  }

  async deleteNote(userId: string, id: string) {
    const deleted = await prisma.note.deleteMany({
      where: { id, userId },
    });
    if (deleted.count === 0) throw AppError.notFound("Note not found.");
  }

  // ===========================================================================
  // SEARCH HISTORY
  // ===========================================================================

  async listSearchHistory(
    userId: string,
    params: { category?: string; page?: number; limit?: number }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 20);
    const where: Prisma.SearchHistoryWhereInput = { userId };
    if (params.category && params.category !== "All") {
      where.category = params.category;
    }

    const [total, items] = await Promise.all([
      prisma.searchHistory.count({ where }),
      prisma.searchHistory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      items,
    };
  }

  async recordSearchHistory(
    userId: string,
    data: {
      query: string;
      category?: string;
      filters?: Record<string, unknown>;
      resultsCount?: number;
    }
  ) {
    const prefs = await prisma.userPreference.findUnique({ where: { userId } });
    if (prefs && !prefs.trackSearchHistory) {
      return null;
    }

    const entry = await prisma.searchHistory.create({
      data: {
        userId,
        query: data.query.trim(),
        category: data.category?.trim() || "All",
        filters: toJsonInput(data.filters),
        resultsCount: data.resultsCount ?? 0,
      },
    });

    return entry;
  }

  async deleteSearchHistoryItem(userId: string, id: string) {
    const deleted = await prisma.searchHistory.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) throw AppError.notFound("Search history entry not found.");
  }

  async clearSearchHistory(userId: string) {
    await prisma.searchHistory.deleteMany({ where: { userId } });
  }

  // ===========================================================================
  // RECENTLY VIEWED
  // ===========================================================================

  async listRecentViews(userId: string, params: { entityType?: string; limit?: number }) {
    const take = Math.min(50, Math.max(1, params.limit || 20));
    return prisma.recentView.findMany({
      where: {
        userId,
        ...(params.entityType && params.entityType !== "ALL"
          ? { entityType: params.entityType }
          : {}),
      },
      orderBy: { viewedAt: "desc" },
      take,
    });
  }

  async recordRecentView(
    userId: string,
    data: {
      entityType: string;
      entityId: string;
      title: string;
      subtitle?: string;
      metadata?: Record<string, unknown>;
    }
  ) {
    const view = await prisma.recentView.upsert({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType: data.entityType,
          entityId: data.entityId,
        },
      },
      update: {
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        metadata: toJsonInput(data.metadata),
        viewedAt: new Date(),
      },
      create: {
        userId,
        entityType: data.entityType,
        entityId: data.entityId,
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        metadata: toJsonInput(data.metadata),
      },
    });

    if (data.entityType === "CANDIDATE" || data.entityType === "COMPARISON") {
      await this.logActivity({
        userId,
        actionType:
          data.entityType === "CANDIDATE" ? "VIEWED_CANDIDATE" : "COMPARED_CANDIDATES",
        entityType: data.entityType,
        entityId: data.entityId,
        title: data.title.trim(),
        description: data.subtitle?.trim() || undefined,
        metadata: data.metadata,
      });
    }

    return view;
  }

  // ===========================================================================
  // DOWNLOAD HISTORY
  // ===========================================================================

  async listDownloads(
    userId: string,
    params: { exportType?: string; page?: number; limit?: number }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 20);
    const where: Prisma.DownloadHistoryWhereInput = { userId };
    if (params.exportType && params.exportType !== "ALL") {
      where.exportType = params.exportType;
    }

    const [total, items] = await Promise.all([
      prisma.downloadHistory.count({ where }),
      prisma.downloadHistory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      items,
    };
  }

  async recordDownload(
    userId: string,
    data: {
      exportType: string;
      title: string;
      fileName: string;
      format: string;
      entityId?: string;
      metadata?: Record<string, unknown>;
    }
  ) {
    const item = await prisma.downloadHistory.create({
      data: {
        userId,
        exportType: data.exportType,
        title: data.title.trim(),
        fileName: data.fileName.trim(),
        format: data.format.trim().toLowerCase(),
        entityId: data.entityId || null,
        metadata: toJsonInput(data.metadata),
      },
    });

    await this.logActivity({
      userId,
      actionType: "DOWNLOADED_REPORT",
      entityType: data.exportType,
      entityId: item.id,
      title: `Exported "${item.title}" (${item.format.toUpperCase()})`,
      description: item.fileName,
    });

    return item;
  }

  async deleteDownload(userId: string, id: string) {
    const deleted = await prisma.downloadHistory.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) throw AppError.notFound("Download record not found.");
  }

  // ===========================================================================
  // ACTIVITY TIMELINE
  // ===========================================================================

  async listActivity(
    userId: string,
    params: { actionType?: string; page?: number; limit?: number }
  ) {
    const { page, limit, skip } = buildPagination(params.page, params.limit ?? 25);
    const where: Prisma.ActivityWhereInput = { userId };
    if (params.actionType && params.actionType !== "ALL") {
      where.actionType = params.actionType;
    }

    const [total, items] = await Promise.all([
      prisma.activity.count({ where }),
      prisma.activity.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      items,
    };
  }

  // ===========================================================================
  // SETTINGS & ACCOUNT DELETION
  // ===========================================================================

  async getSettings(userId: string) {
    return prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  async updateSettings(
    userId: string,
    data: {
      theme?: "light" | "dark" | "system";
      language?: string;
      emailNotifications?: boolean;
      electionAlerts?: boolean;
      defaultState?: string | null;
      defaultElectionYear?: number | null;
      defaultDashboard?: string;
      profilePublic?: boolean;
      trackSearchHistory?: boolean;
    }
  ) {
    return prisma.userPreference.upsert({
      where: { userId },
      update: {
        ...(data.theme !== undefined ? { theme: data.theme } : {}),
        ...(data.language !== undefined ? { language: data.language } : {}),
        ...(data.emailNotifications !== undefined
          ? { emailNotifications: data.emailNotifications }
          : {}),
        ...(data.electionAlerts !== undefined ? { electionAlerts: data.electionAlerts } : {}),
        ...(data.defaultState !== undefined
          ? { defaultState: data.defaultState?.trim() || null }
          : {}),
        ...(data.defaultElectionYear !== undefined
          ? { defaultElectionYear: data.defaultElectionYear }
          : {}),
        ...(data.defaultDashboard !== undefined
          ? { defaultDashboard: data.defaultDashboard }
          : {}),
        ...(data.profilePublic !== undefined ? { profilePublic: data.profilePublic } : {}),
        ...(data.trackSearchHistory !== undefined
          ? { trackSearchHistory: data.trackSearchHistory }
          : {}),
      },
      create: {
        userId,
        theme: data.theme || "light",
        language: data.language || "en",
        emailNotifications: data.emailNotifications ?? true,
        electionAlerts: data.electionAlerts ?? true,
        defaultState: data.defaultState?.trim() || null,
        defaultElectionYear: data.defaultElectionYear ?? null,
        defaultDashboard: data.defaultDashboard || "overview",
        profilePublic: data.profilePublic ?? false,
        trackSearchHistory: data.trackSearchHistory ?? true,
      },
    });
  }

  async deleteAccount(userId: string) {
    await prisma.user.delete({ where: { id: userId } });
    invalidateAuthUserCache(userId);
  }
}

export const userWorkspaceService = new UserWorkspaceService();
