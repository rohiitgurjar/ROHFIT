import { Router } from "express";
import { getWorkoutDetails } from "../controllers/workoutDetailsController";
import { authenticateUser } from "../middleware/authenticateUser";

const router = Router();

router.get("/workouts/:id/details", authenticateUser, getWorkoutDetails);

export default router;