import { Request, Response, NextFunction } from "express";
import { getDashboardData } from "../repositories/dashboardRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

export const getDashboard = async (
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

        const dashboard = await getDashboardData(userId);
        const summary = dashboard.summary;

        return res.status(200).json({
            success: true,
            data: {
                today: {
                    calories: Number(Number(summary.calories).toFixed(2)),
                    protein: Number(Number(summary.protein).toFixed(2)),
                    carbs: Number(Number(summary.carbs).toFixed(2)),
                    fats: Number(Number(summary.fats).toFixed(2)),
                    waterMl: Number(summary.water_ml),
                    workouts: Number(summary.workouts_today)
                },

                latestWeight: summary.latest_weight === null
                    ? null
                    : Number(summary.latest_weight),

                recentWorkouts: dashboard.recentWorkouts.map(workout => ({
                    id: Number(workout.id),
                    name: workout.name,
                    type: workout.type,
                    duration: workout.duration,
                    performedAt: workout.performed_at
                })),

                activeGoals: dashboard.activeGoals.map(goal => ({
                    id: Number(goal.id),
                    goalType: goal.goal_type,
                    targetValue: Number(goal.target_value),
                    startDate: goal.start_date,
                    endDate: goal.end_date
                }))
            }
        });
    } catch (error) {
        next(error);
    }
};