import type { Request, Response, NextFunction } from "express";
import { findFoods, findFoodById, createFood } from "../repositories/foodRepository";
import { foodQuerySchema } from "../schemas/foodSchema";
import { AppError } from "../utils/AppError";
import { toFood } from "../utils/toFood";

function userId(req: Request) {
    const id = Number(req.user?.userId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new AppError("Invalid authenticated user", 401);
    return id;
}

export const getFoods = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = userId(req);
        const parsed = foodQuerySchema.safeParse(req.query);
        if (!parsed.success) throw new AppError("Invalid food search", 400);
        const foods = await findFoods(id, parsed.data.search);
        res.json({ success: true, data: foods.map(toFood) });
    } catch (error) { next(error); }
};

export const getFoodById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = userId(req);
        const foodId = Number(req.params.id);
        if (!Number.isSafeInteger(foodId) || foodId <= 0 || foodId > 2147483647) throw new AppError("Invalid food ID", 400);
        const food = await findFoodById(id, foodId);
        if (!food) throw new AppError("Food not found", 404);
        res.json({ success: true, data: toFood(food) });
    } catch (error) { next(error); }
};

export const createFoodController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = userId(req);
        const { name, caloriesPer100g, proteinPer100g, carbsPer100g, fatsPer100g } = req.body;
        const food = await createFood(id, name, caloriesPer100g, proteinPer100g, carbsPer100g, fatsPer100g);
        res.status(201).json({ success: true, message: "Personal food created", data: toFood(food) });
    } catch (error) { next(error); }
};
