import { Router } from "express";
import { validate } from "../middleware/validate";
import { addSet } from "../controllers/workoutSetController";
import { authenticateUser } from "../middleware/authenticateUser";
import { addSetToWorkoutExerciseSchema } from "../schemas/workoutSetSchema";

const router = Router();

router.post(
    "/workout-exercises/:workoutExerciseId/sets",
    authenticateUser,
    validate(addSetToWorkoutExerciseSchema),
    addSet
);

export default router;