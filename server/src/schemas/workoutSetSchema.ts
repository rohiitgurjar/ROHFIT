import { z } from "zod";

export const addSetToWorkoutExerciseSchema = z.object({
    weight: z.coerce.number().min(0),
    reps: z.coerce.number().int().positive(),
    setOrder: z.coerce.number().int().positive()
});

export const appendSetSchema = addSetToWorkoutExerciseSchema.partial({ setOrder: true });
