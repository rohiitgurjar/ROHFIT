import pool from "../db";

export const getWeightTrend = async (
    userId: number,
    days: number
) => {
    const result = await pool.query(
        `SELECT
            recorded_at::date AS date,
            weight
         FROM weight_records
         WHERE user_id = $1
           AND recorded_at >= CURRENT_DATE - ($2 * INTERVAL '1 day')
         ORDER BY recorded_at`,
        [userId, days]
    );

    return result.rows;
};

export const getWaterTrend = async (
    userId: number,
    days: number
) => {
    const result = await pool.query(
        `SELECT
            recorded_at::date AS date,
            SUM(amount_ml) AS water_ml
         FROM water_intake
         WHERE user_id = $1
           AND recorded_at >= CURRENT_DATE - ($2 * INTERVAL '1 day')
         GROUP BY recorded_at::date
         ORDER BY date`,
        [userId, days]
    );

    return result.rows;
};

export const getNutritionTrend = async (
    userId: number,
    days: number
) => {
    const result = await pool.query(
        `SELECT
            m.consumed_at::date AS date,

            COALESCE(SUM(
                f.calories_per_100g *
                me.quantity_grams / 100
            ), 0) AS calories,

            COALESCE(SUM(
                f.protein_per_100g *
                me.quantity_grams / 100
            ), 0) AS protein,

            COALESCE(SUM(
                f.carbs_per_100g *
                me.quantity_grams / 100
            ), 0) AS carbs,

            COALESCE(SUM(
                f.fats_per_100g *
                me.quantity_grams / 100
            ), 0) AS fats

         FROM meals m
         JOIN meal_entries me
             ON me.meal_id = m.id
         JOIN foods f
             ON f.id = me.food_id

         WHERE m.user_id = $1
           AND m.consumed_at >=
               CURRENT_DATE - ($2 * INTERVAL '1 day')

         GROUP BY m.consumed_at::date
         ORDER BY date`,
        [userId, days]
    );

    return result.rows;
};

export const getWorkoutTrend = async (
    userId: number,
    days: number
) => {
    const result = await pool.query(
        `SELECT
            performed_at::date AS date,
            COUNT(*) AS workout_count,
            COALESCE(SUM(duration), 0) AS total_duration
         FROM workouts
         WHERE user_id = $1
           AND performed_at IS NOT NULL
           AND performed_at >=
               CURRENT_DATE - ($2 * INTERVAL '1 day')
         GROUP BY performed_at::date
         ORDER BY date`,
        [userId, days]
    );

    return result.rows;
};