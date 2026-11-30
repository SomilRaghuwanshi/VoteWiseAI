import { Router } from "express";
import { searchController } from "../controllers/search.controller.js";

const router = Router();

router.get("/", searchController.search);
router.get("/filters", searchController.filters);
router.get("/suggestions", searchController.suggestions);

export default router;
