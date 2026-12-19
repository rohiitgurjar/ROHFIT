import { Request, Response, NextFunction } from "express";
import {
    createWater,
    findWaterByUserId,
    createWeight,
    findWeightByUserId,
    createGoal,
    findGoalsByUserId
} from "../repositories/healthTrackingRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

export const addWater = async (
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

        const { amountMl, recordedAt } = req.body;

        const water = await createWater(
            userId,
            amountMl,
            recordedAt
        );

        return res.status(201).json({
            success: true,
            data: {
                id: Number(water.id),
                amountMl: water.amount_ml,
                recordedAt: water.recorded_at
            }
        });
    } catch (error) {
        next(error);
    }
};

export const getWater = async (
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

        const rows = await findWaterByUserId(userId);

        return res.status(200).json({
            success: true,
            data: rows.map(row => ({
                id: Number(row.id),
                amountMl: row.amount_ml,
                recordedAt: row.recorded_at
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const addWeight = async (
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

        const { weight, recordedAt } = req.body;

        const result = await createWeight(
            userId,
            weight,
            recordedAt
        );

        return res.status(201).json({
            success: true,
            data: {
                id: Number(result.id),
                weight: Number(result.weight),
                recordedAt: result.recorded_at
            }
        });
    } catch (error) {
        next(error);
    }
};

export const getWeight = async (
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

        const rows = await findWeightByUserId(userId);

        return res.status(200).json({
            success: true,
            data: rows.map(row => ({
                id: Number(row.id),
                weight: Number(row.weight),
                recordedAt: row.recorded_at
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const addGoal = async (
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
            goalType,
            targetValue,
            startDate,
            endDate
        } = req.body;

        const goal = await createGoal(
            userId,
            goalType,
            targetValue,
            startDate,
            endDate
        );

        return res.status(201).json({
            success: true,
            data: {
                id: Number(goal.id),
                goalType: goal.goal_type,
                targetValue: Number(goal.target_value),
                startDate: goal.start_date,
                endDate: goal.end_date,
                createdAt: goal.created_at
            }
        });
    } catch (error) {
        next(error);
    }
};

export const getGoals = async (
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

        const rows = await findGoalsByUserId(userId);

        return res.status(200).json({
            success: true,
            data: rows.map(row => ({
                id: Number(row.id),
                goalType: row.goal_type,
                targetValue: Number(row.target_value),
                startDate: row.start_date,
                endDate: row.end_date,
                createdAt: row.created_at
            }))
        });
    } catch (error) {
        next(error);
    }
};