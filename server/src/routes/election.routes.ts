import { Router } from "express";
import { electionController } from "../controllers/election.controller.js";

const router = Router();

router.get("/", electionController.getAllElections);
router.get("/:id", electionController.getElectionById);

export default router;
