import { Router } from "express";
import { candidateController } from "../controllers/candidate.controller.js";

const router = Router();

router.get("/", candidateController.getAllCandidates);
router.get("/:id", candidateController.getCandidateById);

export default router;
