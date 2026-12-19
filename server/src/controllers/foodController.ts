import { Request, Response, NextFunction } from "express";
import {
    findFoods,
    findFoodById,
    createFood
} from "../repositories/foodRepository";

const getFoodId = (req: Request): number | null => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    return id;
};

export const getFoods = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const search =
            typeof req.query.search === "string"
                ? req.query.search.trim()
                : undefined;

        const foods = await findFoods(search);

        return res.status(200).json({
            success: true,
            data: foods.map(food => ({
                id: Number(food.id),
                name: food.name,
                caloriesPer100g: Number(food.calories_per_100g),
                proteinPer100g: Number(food.protein_per_100g),
                carbsPer100g: Number(food.carbs_per_100g),
                fatsPer100g: Number(food.fats_per_100g),
                createdAt: food.created_at
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const getFoodById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = getFoodId(req);

        if (id === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid food ID"
            });
        }

        const food = await findFoodById(id);

        if (!food) {
            return res.status(404).json({
                success: false,
                message: "Food not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                id: Number(food.id),
                name: food.name,
                caloriesPer100g: Number(food.calories_per_100g),
                proteinPer100g: Number(food.protein_per_100g),
                carbsPer100g: Number(food.carbs_per_100g),
                fatsPer100g: Number(food.fats_per_100g),
                createdAt: food.created_at
            }
        });
    } catch (error) {
        next(error);
    }
};

export const createFoodController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {
            name,
            caloriesPer100g,
            proteinPer100g,
            carbsPer100g,
            fatsPer100g
        } = req.body;

        const food = await createFood(
            name,
            caloriesPer100g,
            proteinPer100g,
            carbsPer100g,
            fatsPer100g
        );

        return res.status(201).json({
            success: true,
            message: "Food created successfully",
            data: {
                id: Number(food.id),
                name: food.name,
                caloriesPer100g: Number(food.calories_per_100g),
                proteinPer100g: Number(food.protein_per_100g),
                carbsPer100g: Number(food.carbs_per_100g),
                fatsPer100g: Number(food.fats_per_100g),
                createdAt: food.created_at
            }
        });
    } catch (error) {
        next(error);
    }
};