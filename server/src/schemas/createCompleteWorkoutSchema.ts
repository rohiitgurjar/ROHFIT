import { z } from "zod";

import { workoutSchema } from "./workoutSchema";

export const createCompleteWorkoutSchema = workoutSchema.extend({
    performedAt: z.string().datetime().optional(),
    notes: z.string().trim().optional(),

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
            )
        })
    ).min(1)
});