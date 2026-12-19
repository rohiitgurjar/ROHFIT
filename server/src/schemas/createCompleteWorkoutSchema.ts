import { z } from "zod";

export const createCompleteWorkoutSchema = z.object({
    name: z.string().trim().min(1).max(100),
    type: z.string().trim().min(1).max(50),
    duration: z.coerce.number().int().positive(),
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