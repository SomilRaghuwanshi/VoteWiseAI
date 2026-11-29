import { Router } from "express";
import { comparisonController } from "../controllers/comparison.controller.js";

const router = Router();

router.get("/", comparisonController.compareCandidates);

export default router;
