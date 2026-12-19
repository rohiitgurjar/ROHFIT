import { z } from "zod";

export const createFoodSchema = z.object({
    name: z.string().trim().min(1).max(150),
    caloriesPer100g: z.coerce.number().min(0),
    proteinPer100g: z.coerce.number().min(0),
    carbsPer100g: z.coerce.number().min(0),
    fatsPer100g: z.coerce.number().min(0)
});