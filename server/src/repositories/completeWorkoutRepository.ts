import { AppError } from "../utils/AppError";
import pool from "../db";

type WorkoutExerciseInput = {
    exerciseId: number;
    orderIndex: number;
    sets: {
        weight: number;
        reps: number;
        setOrder: number;
    }[];
};

export const createCompleteWorkout = async (
    userId: number,
    name: string,
    type: string,
    duration: number,
    performedAt: string | undefined,
    notes: string | undefined,
    exercises: WorkoutExerciseInput[]
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const workoutResult = await client.query(
            `INSERT INTO workouts (
                user_id,
                name,
                type,
                duration,
                performed_at,
                notes
            )
            VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, NOW()), $6)
            RETURNING id, name, type, duration, performed_at, notes, created_at`,
            [
                userId,
                name,
                type,
                duration,
                performedAt ?? null,
                notes ?? null
            ]
        );

        const workout = workoutResult.rows[0];

        for (const exercise of exercises) {
            const exerciseCheck = await client.query(
                `SELECT id
                 FROM exercises
                 WHERE id = $1
                   AND is_active = TRUE`,
                [exercise.exerciseId]
            );

            if (exerciseCheck.rows.length === 0) {
                throw new AppError(
                    `Exercise ${exercise.exerciseId} not found or inactive`, 400
                );
            }

            const workoutExerciseResult = await client.query(
                `INSERT INTO workout_exercises (
                    workout_id,
                    exercise_id,
                    order_index
                )
                VALUES ($1, $2, $3)
                RETURNING id`,
                [
                    workout.id,
                    exercise.exerciseId,
                    exercise.orderIndex
                ]
            );

            const workoutExerciseId =
                workoutExerciseResult.rows[0].id;

            for (const set of exercise.sets) {
                await client.query(
                    `INSERT INTO workout_sets (
                        workout_exercise_id,
                        weight,
                        reps,
                        set_order
                    )
                    VALUES ($1, $2, $3, $4)`,
                    [
                        workoutExerciseId,
                        set.weight,
                        set.reps,
                        set.setOrder
                    ]
                );
            }
        }

        await client.query("COMMIT");

        return workout;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};