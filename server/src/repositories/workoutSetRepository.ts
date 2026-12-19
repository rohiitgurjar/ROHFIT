import pool from "../db";

export const addSetToWorkoutExercise = async (
    workoutExerciseId: number,
    userId: number,
    weight: number,
    reps: number,
    setOrder: number
) => {
    const ownershipCheck = await pool.query(
        `SELECT we.id
         FROM workout_exercises we
         JOIN workouts w
             ON w.id = we.workout_id
         WHERE we.id = $1
           AND w.user_id = $2`,
        [workoutExerciseId, userId]
    );

    if (ownershipCheck.rows.length === 0) {
        return null;
    }

    const result = await pool.query(
        `INSERT INTO workout_sets (
            workout_exercise_id,
            weight,
            reps,
            set_order
        )
        VALUES ($1, $2, $3, $4)
        RETURNING id, workout_exercise_id, weight, reps, set_order`,
        [
            workoutExerciseId,
            weight,
            reps,
            setOrder
        ]
    );

    return result.rows[0];
};