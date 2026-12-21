import { Request, Response, NextFunction } from "express";

import {
    getWeightTrend,
    getWaterTrend,
    getNutritionTrend,
    getWorkoutTrend
} from "../repositories/analyticsRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

const getDays = (req: Request): number => {
    const value = Number(req.query.days ?? 7);

    if (!Number.isInteger(value) || value < 1 || value > 365) {
        return 7;
    }

    return value;
};

export const getAnalytics = async (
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

        const days = getDays(req);

        const [
            weight,
            water,
            nutrition,
            workouts
        ] = await Promise.all([
            getWeightTrend(userId, days),
            getWaterTrend(userId, days),
            getNutritionTrend(userId, days),
            getWorkoutTrend(userId, days)
        ]);

        return res.status(200).json({
            success: true,
            data: {
                days,

                weight: weight.map(row => ({
                    date: row.date,
                    weight: Number(row.weight)
                })),

                water: water.map(row => ({
                    date: row.date,
                    waterMl: Number(row.water_ml)
                })),

                nutrition: nutrition.map(row => ({
                    date: row.date,
                    calories: Number(Number(row.calories).toFixed(2)),
                    protein: Number(Number(row.protein).toFixed(2)),
                    carbs: Number(Number(row.carbs).toFixed(2)),
                    fats: Number(Number(row.fats).toFixed(2))
                })),

                workouts: workouts.map(row => ({
                    date: row.date,
                    workoutCount: Number(row.workout_count),
                    totalDuration: Number(row.total_duration)
                }))
            }
        });
    } catch (error) {
        next(error);
    }
};