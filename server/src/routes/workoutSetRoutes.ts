import { Router } from "express";
import { validate } from "../middleware/validate";
import { 
    addSet,
    updateSet,
    deleteSet
} from "../controllers/workoutSetController";
import { authenticateUser } from "../middleware/authenticateUser";
import { addSetToWorkoutExerciseSchema, appendSetSchema } from "../schemas/workoutSetSchema";

const router = Router();

router.post(
    "/workout-exercises/:workoutExerciseId/sets",
    authenticateUser,
    validate(appendSetSchema),
    addSet
);

router.put(
    "/workout-sets/:id",
    authenticateUser,
    validate(addSetToWorkoutExerciseSchema),
    updateSet
);

router.delete(
    "/workout-sets/:id",
    authenticateUser,
    deleteSet
);

export default router;