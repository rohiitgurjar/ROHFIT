import { Router } from "express";
import {
    createMealController,
    getMeals,
    updateMealController,
    deleteMealController
} from "../controllers/mealController";
import { validate } from "../middleware/validate";
import { createMealSchema } from "../schemas/createMealSchema";
import { authenticateUser } from "../middleware/authenticateUser";

const router = Router();

router.get("/meals", authenticateUser, getMeals);

router.post(
    "/meals",
    authenticateUser,
    validate(createMealSchema),
    createMealController
);

router.put("/meals/:id", authenticateUser, validate(createMealSchema), updateMealController);
router.delete("/meals/:id", authenticateUser, deleteMealController);

export default router;