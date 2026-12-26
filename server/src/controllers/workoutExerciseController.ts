import { Request, Response, NextFunction } from "express";

import { 
        addExerciseToWorkout,
        updateWorkoutExercise,
        deleteWorkoutExercise
    } from "../repositories/workoutExerciseRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

const getWorkoutId = (req: Request): number | null => {
    const id = Number(req.params.workoutId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    return id;
};

export const addExercise = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const workoutId = getWorkoutId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (workoutId === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout ID"
            });
        }

        const { exerciseId, orderIndex } = req.body;

        const result = await addExerciseToWorkout(
            workoutId,
            userId,
            exerciseId,
            orderIndex
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(201).json({
            success: true,
            message: "Exercise added to workout successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const updateExercise = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const workoutExerciseId = Number(req.params.id);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (
            !Number.isSafeInteger(workoutExerciseId) ||
            workoutExerciseId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout exercise ID"
            });
        }

        const { exerciseId, orderIndex } = req.body;

        const result = await updateWorkoutExercise(
            workoutExerciseId,
            userId,
            exerciseId,
            orderIndex
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Workout exercise not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout exercise updated successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const deleteExercise = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const workoutExerciseId = Number(req.params.id);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (
            !Number.isSafeInteger(workoutExerciseId) ||
            workoutExerciseId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout exercise ID"
            });
        }

        const result = await deleteWorkoutExercise(
            workoutExerciseId,
            userId
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Workout exercise not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exercise removed from workout successfully"
        });

    } catch (error) {
        next(error);
    }
};