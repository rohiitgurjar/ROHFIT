import { Router } from "express";
import { getRecords, writeRecord, deleteRecord, getGoals, writeGoal, deleteGoal } from "../controllers/healthTrackingController";
import { validate } from "../middleware/validate";
import { authenticateUser } from "../middleware/authenticateUser";
import { createWaterSchema, createWeightSchema, createGoalSchema } from "../schemas/healthTrackingSchema";

const router = Router();

for (const [kind, schema] of [["water", createWaterSchema], ["weight", createWeightSchema]] as const) {
    router.get("/" + kind, authenticateUser, getRecords(kind));
    router.post("/" + kind, authenticateUser, validate(schema), writeRecord(kind));
    router.put("/" + kind + "/:id", authenticateUser, validate(schema), writeRecord(kind, true));
    router.delete("/" + kind + "/:id", authenticateUser, deleteRecord(kind));
}
router.get("/goals", authenticateUser, getGoals);
router.post("/goals", authenticateUser, validate(createGoalSchema), writeGoal());
router.put("/goals/:id", authenticateUser, validate(createGoalSchema), writeGoal(true));
router.delete("/goals/:id", authenticateUser, deleteGoal);
export default router;
