import { Router } from "express";
import { constituencyController } from "../controllers/constituency.controller.js";

const router = Router();

router.get("/", constituencyController.getAllConstituencies);
router.get("/:id", constituencyController.getConstituencyById);

export default router;
