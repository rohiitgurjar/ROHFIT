import pool from "../db";

export const createWater = async (
    userId: number,
    amountMl: number,
    recordedAt?: string
) => {
    const result = await pool.query(
        `INSERT INTO water_intake (
            user_id,
            amount_ml,
            recorded_at
        )
        VALUES ($1, $2, COALESCE($3::timestamptz, NOW()))
        RETURNING id, amount_ml, recorded_at`,
        [userId, amountMl, recordedAt ?? null]
    );

    return result.rows[0];
};

export const findWaterByUserId = async (userId: number) => {
    const result = await pool.query(
        `SELECT id, amount_ml, recorded_at
         FROM water_intake
         WHERE user_id = $1
         ORDER BY recorded_at DESC`,
        [userId]
    );

    return result.rows;
};

export const createWeight = async (
    userId: number,
    weight: number,
    recordedAt?: string
) => {
    const result = await pool.query(
        `INSERT INTO weight_records (
            user_id,
            weight,
            recorded_at
        )
        VALUES ($1, $2, COALESCE($3::timestamptz, NOW()))
        RETURNING id, weight, recorded_at`,
        [userId, weight, recordedAt ?? null]
    );

    return result.rows[0];
};

export const findWeightByUserId = async (userId: number) => {
    const result = await pool.query(
        `SELECT id, weight, recorded_at
         FROM weight_records
         WHERE user_id = $1
         ORDER BY recorded_at DESC`,
        [userId]
    );

    return result.rows;
};

export const createGoal = async (
    userId: number,
    goalType: string,
    targetValue: number,
    startDate: string,
    endDate?: string
) => {
    const result = await pool.query(
        `INSERT INTO fitness_goals (
            user_id,
            goal_type,
            target_value,
            start_date,
            end_date
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
            id,
            goal_type,
            target_value,
            start_date::text AS start_date,
            end_date::text AS end_date,
            created_at`,
        [
            userId,
            goalType,
            targetValue,
            startDate,
            endDate ?? null
        ]
    );

    return result.rows[0];
};

export const findGoalsByUserId = async (userId: number) => {
    const result = await pool.query(
        `SELECT
            id,
            goal_type,
            target_value,
            start_date::text AS start_date,
            end_date::text AS end_date,
            created_at
         FROM fitness_goals
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
    );

    return result.rows;
};