import { Router } from "express";
import { authenticateUser } from "../middleware/authenticateUser";
import { getExercises } from "../controllers/exerciseController";

const router = Router();

router.get("/exercises", authenticateUser, getExercises);

export default router;