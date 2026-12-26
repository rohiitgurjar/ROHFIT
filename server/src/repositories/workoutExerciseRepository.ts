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

export const updateWorkoutExercise = async (
    workoutExerciseId: number,
    userId: number,
    exerciseId: number,
    orderIndex: number
) => {
    const result = await pool.query(
        `UPDATE workout_exercises we
         SET exercise_id = $1,
             order_index = $2
         FROM workouts w
         WHERE we.id = $3
           AND we.workout_id = w.id
           AND w.user_id = $4
         RETURNING we.id, we.workout_id, we.exercise_id, we.order_index`,
        [
            exerciseId,
            orderIndex,
            workoutExerciseId,
            userId
        ]
    );

    return result.rows[0] ?? null;
};

export const deleteWorkoutExercise = async (
    workoutExerciseId: number,
    userId: number
) => {
    const result = await pool.query(
        `DELETE FROM workout_exercises we
         USING workouts w
         WHERE we.id = $1
           AND we.workout_id = w.id
           AND w.user_id = $2
         RETURNING we.id`,
        [
            workoutExerciseId,
            userId
        ]
    );

    return result.rows[0] ?? null;
};