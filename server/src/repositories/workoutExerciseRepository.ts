import pool from "../db";

export const addExerciseToWorkout = async (
    workoutId: number,
    userId: number,
    exerciseId: number,
    orderIndex: number
) => {
    const workoutCheck = await pool.query(
        `SELECT id
         FROM workouts
         WHERE id = $1
           AND user_id = $2`,
        [workoutId, userId]
    );

    if (workoutCheck.rows.length === 0) {
        return null;
    }

    const result = await pool.query(
        `INSERT INTO workout_exercises (
            workout_id,
            exercise_id,
            order_index
        )
        VALUES ($1, $2, $3)
        RETURNING id, workout_id, exercise_id, order_index`,
        [workoutId, exerciseId, orderIndex]
    );

    return result.rows[0];
};