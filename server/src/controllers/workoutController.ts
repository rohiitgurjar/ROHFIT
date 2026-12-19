
import { Request, Response, NextFunction } from "express";

import { 
    findWorkoutsByUserId,
    findWorkoutsById,
    createWorkout as createWorkoutRepository,
    updateWorkout as updateWorkoutRepository,
    deleteWorkout as deleteWorkoutRepository
} from "../repositories/workoutRepository";

// Helper: validate authenticated user ID
const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

// Helper: validate workout ID
const getWorkoutId = (req: Request): number | null => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    return id;
};

// GET all workouts belonging to logged-in user
export const getWorkouts = async (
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

        const rows = await findWorkoutsByUserId(userId);

        let workouts = rows.map((workout) => ({
            ...workout,
            id: Number(workout.id)
        }));

        const { type, minDuration, search, sortBy, order } = req.query;

        if (type) {
            workouts = workouts.filter(
                (w) => w.type.toLowerCase() === String(type).toLowerCase()
            );
        }

        if (minDuration !== undefined) {
            const min = Number(minDuration);

            if (!Number.isFinite(min) || min < 0) {
                return res.status(400).json({
                    success: false,
                    message: "minDuration must be non-negative"
                });
            }

            workouts = workouts.filter((w) => w.duration >= min);
        }

        if (search) {
            workouts = workouts.filter(
                (w) => w.name.toLowerCase().includes(String(search).toLowerCase())
            );
        }

        if (sortBy && sortBy !== "duration") {
            return res.status(400).json({
                success: false,
                message: "Invalid sortBy parameter"
            });
        }

        if (order && order !== "asc" && order !== "desc") {
            return res.status(400).json({
                success: false,
                message: "Order must be asc or desc"
            });
        }

        if (sortBy === "duration") {
            workouts.sort((a, b) =>
                order === "desc"
                    ? b.duration - a.duration
                    : a.duration - b.duration
            );
        }

        return res.status(200).json({
            success: true,
            data: workouts
        });

    } catch (error) {
        next(error);
    }
};

// GET one workout belonging to logged-in user
export const getWorkoutById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const id = getWorkoutId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (id === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout ID"
            });
        }

        const workout = await findWorkoutsById(
            id,
            userId
        );

        if (!workout) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                ...workout,
                id: Number(workout.id)
            }
        });

    } catch (error) {
        next(error);
    }
};

// POST: Create workout
export const createWorkout = async (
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

        const { name, type, duration } = req.body;

        const workout = await createWorkoutRepository(
            userId,
            name.trim(),
            type.trim(),
            duration

        )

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

// PUT: Update workout
export const updateWorkout = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const id = getWorkoutId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (id === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout ID"
            });
        }

        const { name, type, duration } = req.body;

        const workout = await updateWorkoutRepository(
            id,
            userId,
            name.trim(),
            type.trim(),
            duration
        );

        if (!workout) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout updated successfully",
            data: {
                ...workout,
                id: Number(workout.id)
            }
        });

    } catch (error) {
        next(error);
    }
};

// DELETE: Delete workout
export const deleteWorkout = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const id = getWorkoutId(req);

        if (userId === null) {
            return res.status(401).json({
                success: false,
                message: "Invalid authenticated user"
            });
        }

        if (id === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout ID"
            });
        }

        const workout = await deleteWorkoutRepository(
            id,
            userId
        );

        if (!workout) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};
