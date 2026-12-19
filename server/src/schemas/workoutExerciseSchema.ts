import { z } from "zod";

export const addExerciseToWorkoutSchema = z.object({
    exerciseId: z.coerce.number().int().positive(),
    orderIndex: z.coerce.number().int().positive()
});