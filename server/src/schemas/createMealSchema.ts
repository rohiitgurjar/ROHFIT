import { z } from "zod";

export const createMealSchema = z.object({
    name: z.string().trim().min(1).max(100),
    mealType: z.string().trim().toLowerCase().max(30).optional(),
    consumedAt: z.string().datetime().optional(),
    entries: z.array(
        z.object({
            foodId: z.number().int().positive().max(2147483647),
            quantityGrams: z.number().min(0.01).max(999999.99)
                .transform(value => Number(value.toFixed(2)))
        })
    ).min(1).max(100)
});

export const mealQuerySchema = z.object({ date: z.string().date().optional() });
export type MealInput = z.infer<typeof createMealSchema>;
