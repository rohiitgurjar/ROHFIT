import { Router } from "express";

import {
    addWater,
    getWater,
    addWeight,
    getWeight,
    addGoal,
    getGoals
} from "../controllers/healthTrackingController";

import { validate } from "../middleware/validate";
import { authenticateUser } from "../middleware/authenticateUser";

import {
    createWaterSchema,
    createWeightSchema,
    createGoalSchema
} from "../schemas/healthTrackingSchema";

const router = Router();

router.post(
    "/water",
    authenticateUser,
    validate(createWaterSchema),
    addWater
);

router.get("/water", authenticateUser, getWater);

router.post(
    "/weight",
    authenticateUser,
    validate(createWeightSchema),
    addWeight
);

router.get("/weight", authenticateUser, getWeight);

router.post(
    "/goals",
    authenticateUser,
    validate(createGoalSchema),
    addGoal
);

router.get("/goals", authenticateUser, getGoals);

export default router;