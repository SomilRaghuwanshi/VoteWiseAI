import { Router } from "express";
import { partyController } from "../controllers/party.controller.js";

const router = Router();

router.get("/", partyController.getAllParties);
router.get("/:id", partyController.getPartyById);

export default router;
