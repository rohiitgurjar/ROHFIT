import { z } from "zod";

const nutrient = (max: number) => z.number().min(0).max(max)
    .transform(value => Number(value.toFixed(2)));

export const createFoodSchema = z.object({
    name: z.string().trim().min(1).max(150),
    caloriesPer100g: nutrient(900),
    proteinPer100g: nutrient(100),
    carbsPer100g: nutrient(100),
    fatsPer100g: nutrient(100)
}).refine(food => food.proteinPer100g + food.carbsPer100g + food.fatsPer100g <= 101, {
    message: "Combined macronutrients cannot exceed 100 g per 100 g (allowing label rounding)"
});

export const foodQuerySchema = z.object({
    search: z.string().trim().max(150).optional()
});
