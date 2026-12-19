
import { Router } from "express";

import {
    getWorkouts,
    getWorkoutById,
    createWorkout,
    updateWorkout,
    deleteWorkout
} from "../controllers/workoutController";

// Complete Workout
import { createCompleteWorkoutController } from "../controllers/completeWorkoutController";
import { createCompleteWorkoutSchema } from "../schemas/createCompleteWorkoutSchema";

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


// Complete Workout
router.post(
    "/complete",
    authenticateUser,
    validate(createCompleteWorkoutSchema),
    createCompleteWorkoutController
);

export default router;
