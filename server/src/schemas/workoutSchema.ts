import { z } from "zod";

export const workoutSchema = z.object({
    name: z.string().trim().min(3).max(100),

    type:z.enum([
        "cardio",
        "strength",
        "flexibility",
    ]),

    duration: z.int().positive()
})