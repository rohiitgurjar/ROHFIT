import { z } from "zod";

export const workoutSchema = z.object({
    name: z.string().trim().min(3).max(100),
    type: z.string().trim().toLowerCase().pipe(
        z.enum(["cardio", "strength", "flexibility", "hypertrophy", "mobility"])
    ),
    duration: z.int().positive().max(2147483647),
    performedAt: z.string().datetime().optional(),
    notes: z.string().trim().max(1000).optional()
});
