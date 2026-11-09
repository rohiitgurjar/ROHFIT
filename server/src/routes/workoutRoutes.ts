import { Router } from "express";
import { getWorkouts , getWorkoutById , createWorkout } from "../controllers/workoutControllers";
import { validate } from "../middleware/validate";
import { authenticateUser } from "../middleware/authenticateUser";
import { workoutSchema } from "../schemas/workoutSchema";


const router = Router();

//All Routes below required authentication

// GET /api/workouts
router.get("/", authenticateUser, getWorkouts);

//GET /api/workouts/:id
router.get("/:id", authenticateUser, getWorkoutById);

//POST /api/workouts with ZOD validation
router.post("/", authenticateUser, validate(workoutSchema), createWorkout);


export default router;