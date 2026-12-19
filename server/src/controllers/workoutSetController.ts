import { Request, Response, NextFunction } from "express";

import {
    addSetToWorkoutExercise
} from "../repositories/workoutSetRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

const getWorkoutExerciseId = (req: Request): number | null => {
    const id = Number(req.params.workoutExerciseId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    return id;
};

export const addSet = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const workoutExerciseId = getWorkoutExerciseId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (workoutExerciseId === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout exercise ID"
            });
        }

        const {
            weight,
            reps,
            setOrder
        } = req.body;

        const result = await addSetToWorkoutExercise(
            workoutExerciseId,
            userId,
            weight,
            reps,
            setOrder
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Workout exercise not found"
            });
        }

        return res.status(201).json({
            success: true,
            message: "Set added successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};