import { Router } from "express";
import { authenticateUser } from "../middleware/authenticateUser";
import { validate } from "../middleware/validate";
import { addExerciseToWorkoutSchema } from "../schemas/workoutExerciseSchema";
import { 
        addExercise,
        updateExercise,
        deleteExercise
} from "../controllers/workoutExerciseController";


const router = Router();

router.post(
    "/workouts/:workoutId/exercises",
    authenticateUser,
    validate(addExerciseToWorkoutSchema),
    addExercise
);

router.put(
    "/workout-exercises/:id",
    authenticateUser,
    validate(addExerciseToWorkoutSchema),
    updateExercise
);

router.delete(
    "/workout-exercises/:id",
    authenticateUser,
    deleteExercise
);

export default router;