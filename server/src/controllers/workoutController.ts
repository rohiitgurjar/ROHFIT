
import { Request, Response, NextFunction } from "express";
import { workoutQuerySchema } from "../schemas/workoutQuerySchema";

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

        const parsed = workoutQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout filters",
                errors: parsed.error.issues
            });
        }

        const { workouts, pagination } = await findWorkoutsByUserId(userId, parsed.data);
        return res.status(200).json({ success: true, data: workouts, pagination });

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

        const { name, type, duration, performedAt, notes } = req.body;

        const workout = await createWorkoutRepository(
            userId,
            name.trim(),
            type.trim(),
            duration,
            performedAt,
            notes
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

        const { name, type, duration, performedAt, notes } = req.body;

        const workout = await updateWorkoutRepository(
            id,
            userId,
            name.trim(),
            type.trim(),
            duration,
            performedAt,
            notes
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
