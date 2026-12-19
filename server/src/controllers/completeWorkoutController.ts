import { Request, Response, NextFunction } from "express";
import { createCompleteWorkout } from "../repositories/completeWorkoutRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};


export const createCompleteWorkoutController = async (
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
            type,
            duration,
            performedAt,
            notes,
            exercises
        } = req.body;

        const workout = await createCompleteWorkout(
            userId,
            name,
            type,
            duration,
            performedAt,
            notes,
            exercises
        );

        return res.status(201).json({
            success: true,
            message: "Workout created successfully",
            data: {
                ...workout,
                id: Number(workout.id)
            }
        });
    } catch (error) {
        next(error);
    }
};