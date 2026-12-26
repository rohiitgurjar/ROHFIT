import { z } from "zod";

import { workoutSchema } from "./workoutSchema";

export const createCompleteWorkoutSchema = workoutSchema.extend({
    exercises: z.array(
        z.object({
            exerciseId: z.coerce.number().int().positive(),
            orderIndex: z.coerce.number().int().positive(),

            sets: z.array(
                z.object({
                    weight: z.coerce.number().min(0),
                    reps: z.coerce.number().int().positive(),
                    setOrder: z.coerce.number().int().positive()
                })
            ).max(100)
        })
    ).min(1).max(100)
});