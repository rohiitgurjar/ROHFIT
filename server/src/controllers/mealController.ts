import { Request, Response, NextFunction } from "express";
import {
    createMeal,
    findMealsByUserId
} from "../repositories/mealRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

export const createMealController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        const {
            name,
            mealType,
            consumedAt,
            entries
        } = req.body;

        const result = await createMeal(
            userId,
            name,
            mealType,
            consumedAt,
            entries
        );

        return res.status(201).json({
            success: true,
            message: "Meal created successfully",
            data: {
                id: Number(result.meal.id),
                name: result.meal.name,
                mealType: result.meal.meal_type,
                consumedAt: result.meal.consumed_at,
                entries: result.entries.map(entry => ({
                    id: Number(entry.id),
                    foodId: Number(entry.food_id),
                    quantityGrams: Number(entry.quantity_grams)
                }))
            }
        });
    } catch (error) {
        next(error);
    }
};

export const getMeals = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        const rows = await findMealsByUserId(userId);

        const meals = new Map<number, any>();

        for (const row of rows) {
            const mealId = Number(row.meal_id);

            if (!meals.has(mealId)) {
                meals.set(mealId, {
                    id: mealId,
                    name: row.meal_name,
                    mealType: row.meal_type,
                    consumedAt: row.consumed_at,
                    entries: []
                });
            }

            if (row.entry_id !== null) {
                const quantity = Number(row.quantity_grams);

                const calories =
                    Number(row.calories_per_100g) *
                    quantity / 100;

                const protein =
                    Number(row.protein_per_100g) *
                    quantity / 100;

                const carbs =
                    Number(row.carbs_per_100g) *
                    quantity / 100;

                const fats =
                    Number(row.fats_per_100g) *
                    quantity / 100;

                meals.get(mealId).entries.push({
                    id: Number(row.entry_id),
                    food: {
                        id: Number(row.food_id),
                        name: row.food_name
                    },
                    quantityGrams: quantity,
                    nutrition: {
                        calories: Number(calories.toFixed(2)),
                        protein: Number(protein.toFixed(2)),
                        carbs: Number(carbs.toFixed(2)),
                        fats: Number(fats.toFixed(2))
                    }
                });
            }
        }

        return res.status(200).json({
            success: true,
            data: Array.from(meals.values())
        });
    } catch (error) {
        next(error);
    }
};