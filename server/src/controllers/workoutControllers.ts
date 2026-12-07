
import { Request, Response, NextFunction } from "express";
import pool from "../db";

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

        const result = await pool.query(
            `SELECT id, name, type, duration, created_at
             FROM workouts
             WHERE user_id = $1
             ORDER BY id`,
            [userId]
        );

        let workouts = result.rows.map((workout) => ({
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

        const result = await pool.query(
            `SELECT id, name, type, duration, created_at
             FROM workouts
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                ...result.rows[0],
                id: Number(result.rows[0].id)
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

        const result = await pool.query(
            `INSERT INTO workouts (name, type, duration, user_id)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, type, duration, created_at`,
            [name.trim(), type.trim(), duration, userId]
        );

        return res.status(201).json({
            success: true,
            message: "Workout created successfully",
            data: {
                ...result.rows[0],
                id: Number(result.rows[0].id)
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

        const result = await pool.query(
            `UPDATE workouts
             SET name = $1, type = $2, duration = $3
             WHERE id = $4 AND user_id = $5
             RETURNING id, name, type, duration, created_at`,
            [name.trim(), type.trim(), duration, id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout updated successfully",
            data: {
                ...result.rows[0],
                id: Number(result.rows[0].id)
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

        const result = await pool.query(
            `DELETE FROM workouts
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [id, userId]
        );

        if (result.rows.length === 0) {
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
