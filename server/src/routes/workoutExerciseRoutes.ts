import { Router } from "express";
import { authenticateUser } from "../middleware/authenticateUser";
import { addExercise } from "../controllers/workoutExerciseController";
import { validate } from "../middleware/validate";
import { addExerciseToWorkoutSchema } from "../schemas/workoutExerciseSchema";

const router = Router();

router.post(
    "/workouts/:workoutId/exercises",
    authenticateUser,
    validate(addExerciseToWorkoutSchema),
    addExercise
);

export default router;