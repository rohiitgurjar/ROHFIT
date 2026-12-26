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

export const updateWorkoutSet = async (
    workoutSetId: number,
    userId: number,
    weight: number,
    reps: number,
    setOrder: number
) => {
    const result = await pool.query(
        `UPDATE workout_sets ws
         SET weight = $1,
             reps = $2,
             set_order = $3
         FROM workout_exercises we
         JOIN workouts w
             ON w.id = we.workout_id
         WHERE ws.id = $4
           AND ws.workout_exercise_id = we.id
           AND w.user_id = $5
         RETURNING ws.id,
                   ws.workout_exercise_id,
                   ws.weight,
                   ws.reps,
                   ws.set_order`,
        [
            weight,
            reps,
            setOrder,
            workoutSetId,
            userId
        ]
    );

    return result.rows[0] ?? null;
};

export const deleteWorkoutSet = async (
    workoutSetId: number,
    userId: number
) => {
    const result = await pool.query(
        `DELETE FROM workout_sets ws
         USING workout_exercises we, workouts w
         WHERE ws.id = $1
           AND ws.workout_exercise_id = we.id
           AND we.workout_id = w.id
           AND w.user_id = $2
         RETURNING ws.id`,
        [
            workoutSetId,
            userId
        ]
    );

    return result.rows[0] ?? null;
};