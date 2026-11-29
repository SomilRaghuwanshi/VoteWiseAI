import { Router } from "express";
import { analyticsController } from "../controllers/analytics.controller.js";

const router = Router();

router.get("/overview", analyticsController.getOverview);
router.get("/states", analyticsController.getStates);
router.get("/parties", analyticsController.getParties);
router.get("/elections", analyticsController.getElections);

export default router;
