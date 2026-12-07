
import { Router } from "express";

import {
    getWorkouts,
    getWorkoutById,
    createWorkout,
    updateWorkout,
    deleteWorkout
} from "../controllers/workoutControllers";

import { authenticateUser } from "../middleware/authenticateUser";
import { validate } from "../middleware/validate";
import { workoutSchema } from "../schemas/workoutSchema";

const router = Router();

// All workout routes require authentication

// GET all workouts
router.get("/", authenticateUser, getWorkouts);

// GET one workout
router.get("/:id", authenticateUser, getWorkoutById);

// CREATE workout
router.post(
    "/",
    authenticateUser,
    validate(workoutSchema),
    createWorkout
);

// UPDATE workout
router.put(
    "/:id",
    authenticateUser,
    validate(workoutSchema),
    updateWorkout
);

// DELETE workout
router.delete("/:id", authenticateUser, deleteWorkout);

export default router;
