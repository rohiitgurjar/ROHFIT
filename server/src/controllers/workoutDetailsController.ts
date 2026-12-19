import { Request, Response, NextFunction } from "express";
import { findWorkoutDetails } from "../repositories/workoutDetailsRepository";

const getUserId = (req: Request): number | null => {
    const userId = Number(req.user?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
};

const getWorkoutId = (req: Request): number | null => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }

    return id;
};

export const getWorkoutDetails = async (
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

        const rows = await findWorkoutDetails(workoutId, userId);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        const firstRow = rows[0];

        const workout = {
            id: Number(firstRow.workout_id),
            name: firstRow.workout_name,
            type: firstRow.workout_type,
            duration: firstRow.duration,
            performedAt: firstRow.performed_at,
            notes: firstRow.notes,
            createdAt: firstRow.created_at,
            exercises: [] as any[]
        };

        for (const row of rows) {
            let exercise = workout.exercises.find(
                (item) => item.id === Number(row.exercise_id)
                    && item.orderIndex === row.order_index
            );

            if (!exercise) {
                exercise = {
                    id: Number(row.exercise_id),
                    name: row.exercise_name,
                    muscleGroup: row.muscle_group,
                    equipment: row.equipment,
                    orderIndex: row.order_index,
                    sets: []
                };

                workout.exercises.push(exercise);
            }

            if (row.set_id !== null) {
                exercise.sets.push({
                    id: Number(row.set_id),
                    weight: Number(row.weight),
                    reps: row.reps,
                    setOrder: row.set_order
                });
            }
        }

        return res.status(200).json({
            success: true,
            data: workout
        });
    } catch (error) {
        next(error);
    }
};