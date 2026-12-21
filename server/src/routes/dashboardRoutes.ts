import { Router } from "express";
import { getDashboard } from "../controllers/dashboardController";
import { authenticateUser } from "../middleware/authenticateUser";

const router = Router();

router.get("/dashboard", authenticateUser, getDashboard);

export default router;