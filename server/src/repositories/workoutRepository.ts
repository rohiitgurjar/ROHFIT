import pool from "../db";

export const findWorkoutsByUserId = async (userId: number) => {
    const result = await pool.query(
        `SELECT id, name, type, duration, performed_at, notes, created_at
         FROM workouts
         WHERE user_id = $1
         ORDER BY COALESCE(performed_at, created_at) DESC, id DESC`,
        [userId]
    );

    return result.rows;
};

export const findWorkoutsById = async (
        workoutId: number,
        userId: number
        ) => {
        const result = await pool.query(
            `SELECT id, name, type, duration, performed_at, notes, created_at
            FROM workouts
            WHERE id = $1 AND user_id = $2`,
            [workoutId, userId]
        );
        
        return result.rows[0] ?? null;
};

export const createWorkout = async (
    userId: number,
    name: string,
    type: string,
    duration: number,
    performedAt?: string,
    notes?: string
) => {
    const result = await pool.query(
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

    return result.rows[0];
};

export const updateWorkout = async (
    workoutId: number,
    userId: number,
    name: string,
    type: string,
    duration: number
) => {
    const result = await pool.query(
        `UPDATE workouts
         SET name = $1,
             type = $2,
             duration = $3
         WHERE id = $4
           AND user_id = $5
         RETURNING id, name, type, duration, performed_at, notes, created_at`,
        [
            name,
            type,
            duration,
            workoutId,
            userId
        ]
    );

    return result.rows[0] ?? null;
};

export const deleteWorkout = async (
    workoutId: number,
    userId: number
) => {
    const result = await pool.query(
        `DELETE FROM workouts
         WHERE id = $1
           AND user_id = $2
         RETURNING id`,
        [workoutId, userId]
    );

    return result.rows[0] ?? null;
};