import { Router } from "express";
import {
    getFoods,
    getFoodById,
    createFoodController
} from "../controllers/foodController";
import { validate } from "../middleware/validate";
import { createFoodSchema } from "../schemas/foodSchema";

const router = Router();

router.get("/foods", getFoods);
router.get("/foods/:id", getFoodById);

router.post(
    "/foods",
    validate(createFoodSchema),
    createFoodController
);

export default router;