import type { Request, Response, NextFunction } from "express";
import { saveMeal, deleteMeal, findMealsByUserId } from "../repositories/mealRepository";
import { mealQuerySchema } from "../schemas/createMealSchema";
import { AppError } from "../utils/AppError";
import { toFood } from "../utils/toFood";

function getUserId(req: Request) {
    const id = Number(req.user?.userId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new AppError("Invalid authenticated user", 401);
    return id;
}

function getMealId(req: Request) {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new AppError("Invalid meal ID", 400);
    return id;
}

function nutrition(calories: unknown, protein: unknown, carbs: unknown, fats: unknown) {
    const round = (value: unknown) => Number(Number(value ?? 0).toFixed(2));
    return { calories: round(calories), protein: round(protein), carbs: round(carbs), fats: round(fats) };
}
type Entry = { id: number; food: ReturnType<typeof toFood>; quantityGrams: number; nutrition: ReturnType<typeof nutrition> };
type Meal = { id: number; name: string; mealType: string | null; consumedAt: string; entries: Entry[]; totals: ReturnType<typeof nutrition> };

async function writeMeal(req: Request, res: Response, next: NextFunction, edit = false) {
    try {
        const result = await saveMeal(getUserId(req), req.body, edit ? getMealId(req) : undefined);
        res.status(edit ? 200 : 201).json({
            success: true, message: edit ? "Meal updated successfully" : "Meal created successfully",
            data: {
                id: Number(result.meal.id), name: result.meal.name,
                mealType: result.meal.meal_type, consumedAt: result.meal.consumed_at,
                entries: result.entries.map(entry => ({
                    id: Number(entry.id), foodId: Number(entry.food_id),
                    quantityGrams: Number(entry.quantity_grams)
                }))
            }
        });
    } catch (error) { next(error); }
}

export const createMealController = (req: Request, res: Response, next: NextFunction) => writeMeal(req, res, next);
export const updateMealController = (req: Request, res: Response, next: NextFunction) => writeMeal(req, res, next, true);

export const deleteMealController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!await deleteMeal(getUserId(req), getMealId(req))) throw new AppError("Meal not found", 404);
        res.json({ success: true, message: "Meal deleted successfully" });
    } catch (error) { next(error); }
};

export const getMeals = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = getUserId(req);
        const parsed = mealQuerySchema.safeParse(req.query);
        if (!parsed.success) throw new AppError("Invalid meal date", 400);
        const rows = await findMealsByUserId(userId, parsed.data.date);
        const meals = new Map<number, Meal>();

        for (const row of rows) {
            const mealId = Number(row.meal_id);
            if (!meals.has(mealId)) {
                meals.set(mealId, {
                    id: mealId, name: row.meal_name, mealType: row.meal_type,
                    consumedAt: row.consumed_at, entries: [],
                    totals: nutrition(row.meal_calories, row.meal_protein, row.meal_carbs, row.meal_fats)
                });
            }
            if (row.entry_id !== null) {
                meals.get(mealId)!.entries.push({
                    id: Number(row.entry_id),
                    food: toFood({ ...row, id: row.food_id, name: row.food_name, user_id: row.food_user_id }),
                    quantityGrams: Number(row.quantity_grams),
                    nutrition: nutrition(row.calories, row.protein, row.carbs, row.fats)
                });
            }
        }
        const first = rows[0];
        res.json({
            success: true, data: [...meals.values()],
            totals: nutrition(first?.total_calories, first?.total_protein, first?.total_carbs, first?.total_fats)
        });
    } catch (error) { next(error); }
};
