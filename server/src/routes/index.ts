import { Router } from "express";
import candidateRoutes from "./candidate.routes.js";
import electionRoutes from "./election.routes.js";
import partyRoutes from "./party.routes.js";
import constituencyRoutes from "./constituency.routes.js";
import searchRoutes from "./search.routes.js";
import comparisonRoutes from "./comparison.routes.js";
import analyticsRoutes from "./analytics.routes.js";
import aiRoutes from "./ai.routes.js";
import authRoutes from "./auth.routes.js";
import userWorkspaceRoutes from "./userWorkspace.routes.js";
import adminRoutes from "./admin.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/candidates", candidateRoutes);
router.use("/elections", electionRoutes);
router.use("/parties", partyRoutes);
router.use("/constituencies", constituencyRoutes);
router.use("/search", searchRoutes);
router.use("/compare", comparisonRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/ai", aiRoutes);
router.use("/", userWorkspaceRoutes);

export default router;
