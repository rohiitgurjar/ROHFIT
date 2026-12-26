import pool from "../db";

export const findWorkoutDetails = async (
    workoutId: number,
    userId: number
) => {
    const result = await pool.query(
        `SELECT
            w.id AS workout_id,
            w.name AS workout_name,
            w.type AS workout_type,
            w.duration,
            w.performed_at,
            w.notes,
            w.created_at,

            we.id AS workout_exercise_id,
            we.order_index,

            e.id AS exercise_id,
            e.name AS exercise_name,
            e.muscle_group,
            e.equipment,

            ws.id AS set_id,
            ws.weight,
            ws.reps,
            ws.set_order

         FROM workouts w

         LEFT JOIN workout_exercises we
             ON we.workout_id = w.id

         LEFT JOIN exercises e
             ON e.id = we.exercise_id

         LEFT JOIN workout_sets ws
             ON ws.workout_exercise_id = we.id

         WHERE w.id = $1
           AND w.user_id = $2

         ORDER BY
             we.order_index,
             ws.set_order`,
        [workoutId, userId]
    );

    return result.rows;
};