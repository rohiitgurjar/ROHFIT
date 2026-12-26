import pool from "../db";

import type { WorkoutQuery } from "../schemas/workoutQuerySchema";

export const findWorkoutsByUserId = async (userId: number, query: WorkoutQuery) => {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    // Only fixed, validated SQL fragments are interpolated. Values remain parameters.
    const direction = (query.order ?? (query.sortBy === "duration" ? "asc" : "desc")) === "asc" ? "ASC" : "DESC";
    const sort = query.sortBy === "duration"
        ? `duration ${direction}, activity_date DESC, id DESC`
        : `activity_date ${direction}, id ${direction}`;

    const result = await pool.query(
        `WITH filtered AS (
            SELECT id, name, type, duration, performed_at, notes, created_at,
                   COALESCE(performed_at, created_at) AS activity_date
            FROM workouts
            WHERE user_id = $1
                AND ($2::text IS NULL OR position(lower($2) in lower(name)) > 0)
                AND ($3::text IS NULL OR lower(trim(type)) = $3)
                AND ($4::int IS NULL OR duration >= $4)
                AND ($5::date IS NULL OR COALESCE(performed_at, created_at)::date >= $5)
                AND ($6::date IS NULL OR COALESCE(performed_at, created_at)::date <= $6)
        ), selected AS (
            SELECT * FROM filtered
            ORDER BY ${sort}
            LIMIT $7 OFFSET $8
        )
        SELECT selected.*, totals.total
        FROM (SELECT COUNT(*) AS total FROM filtered) totals
        LEFT JOIN selected ON TRUE
        ORDER BY ${sort}`,
        [userId, query.search || null, query.type || null, query.minDuration ?? null,
            query.from ?? null, query.to ?? null, limit, (page - 1) * limit]
    );
    const total = Number(result.rows[0].total);
    const workouts = result.rows.filter(row => row.id !== null)
        .map(({ total: _total, activity_date: _date, ...workout }) => ({
            ...workout, id: Number(workout.id)
        }));
    return { workouts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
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
    duration: number,
    performedAt?: string,
    notes?: string
) => {
    const result = await pool.query(
        `UPDATE workouts
         SET name = $1,
             type = $2,
             duration = $3,
             performed_at = COALESCE($6::timestamptz, performed_at),
             notes = CASE WHEN $7::text IS NULL THEN notes ELSE NULLIF($7::text, '') END
         WHERE id = $4
           AND user_id = $5
         RETURNING id, name, type, duration, performed_at, notes, created_at`,
        [
            name,
            type,
            duration,
            workoutId,
            userId,
            performedAt ?? null,
            notes ?? null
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