import { z } from "zod";

export const createMealSchema = z.object({
    name: z.string().trim().min(1).max(100),
    mealType: z.string().trim().max(30).optional(),
    consumedAt: z.string().datetime().optional(),

    entries: z.array(
        z.object({
            foodId: z.coerce.number().int().positive(),
            quantityGrams: z.coerce.number().positive()
        })
    ).min(1)
});