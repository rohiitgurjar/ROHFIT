import { Router } from "express";
import { getAnalytics } from "../controllers/analyticsController";
import { authenticateUser } from "../middleware/authenticateUser";

const router = Router();

router.get("/analytics", authenticateUser, getAnalytics);

export default router;