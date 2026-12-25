import { Router } from "express";
import { analyticsController } from "../controllers/analytics.controller.js";

const router = Router();

router.get("/overview", analyticsController.getOverview);
router.get("/states", analyticsController.getStates);
router.get("/explorer", analyticsController.getExplorerStates);
router.get("/state-detail", analyticsController.getStateDetail);
router.get("/parties", analyticsController.getParties);
router.get("/elections", analyticsController.getElections);
router.get("/trends", analyticsController.getTrends);
router.get("/constituencies", analyticsController.getConstituencies);
router.get("/candidates", analyticsController.getCandidates);
router.get("/dashboard", analyticsController.getDashboard);

export default router;
