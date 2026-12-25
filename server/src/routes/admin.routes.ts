import { Router } from "express";
import { adminController } from "../controllers/admin.controller.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth, requireAdmin);
router.get("/analytics", adminController.getAnalytics);

export default router;
