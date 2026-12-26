import pool from "../db";

export const getDashboardData = async (userId: number) => {
    const result = await pool.query(
        `
        SELECT
            COALESCE((
                SELECT SUM(
                    f.calories_per_100g * me.quantity_grams / 100
                )
                FROM meals m
                JOIN meal_entries me
                    ON me.meal_id = m.id
                JOIN foods f
                    ON f.id = me.food_id
                WHERE m.user_id = $1
                  AND m.consumed_at::date = CURRENT_DATE
            ), 0) AS calories,

            COALESCE((
                SELECT SUM(
                    f.protein_per_100g * me.quantity_grams / 100
                )
                FROM meals m
                JOIN meal_entries me
                    ON me.meal_id = m.id
                JOIN foods f
                    ON f.id = me.food_id
                WHERE m.user_id = $1
                  AND m.consumed_at::date = CURRENT_DATE
            ), 0) AS protein,

            COALESCE((
                SELECT SUM(
                    f.carbs_per_100g * me.quantity_grams / 100
                )
                FROM meals m
                JOIN meal_entries me
                    ON me.meal_id = m.id
                JOIN foods f
                    ON f.id = me.food_id
                WHERE m.user_id = $1
                  AND m.consumed_at::date = CURRENT_DATE
            ), 0) AS carbs,

            COALESCE((
                SELECT SUM(
                    f.fats_per_100g * me.quantity_grams / 100
                )
                FROM meals m
                JOIN meal_entries me
                    ON me.meal_id = m.id
                JOIN foods f
                    ON f.id = me.food_id
                WHERE m.user_id = $1
                  AND m.consumed_at::date = CURRENT_DATE
            ), 0) AS fats,

            COALESCE((
                SELECT SUM(amount_ml)
                FROM water_intake
                WHERE user_id = $1
                  AND recorded_at::date = CURRENT_DATE
            ), 0) AS water_ml,

            (
                SELECT weight
                FROM weight_records
                WHERE user_id = $1
                AND recorded_at <= NOW()
                ORDER BY recorded_at DESC, id DESC
                LIMIT 1
            ) AS latest_weight,

            (
                SELECT COUNT(*)
                FROM workouts
                WHERE user_id = $1
                  AND COALESCE(performed_at, created_at)::date = CURRENT_DATE
            ) AS workouts_today
        `,
        [userId]
    );

    const recentWorkouts = await pool.query(
        `
        SELECT
            id,
            name,
            type,
            duration,
            COALESCE(performed_at, created_at) AS performed_at
        FROM workouts
        WHERE user_id = $1
        ORDER BY COALESCE(performed_at, created_at) DESC, id DESC
        LIMIT 5
        `,
        [userId]
    );

    const activeGoals = await pool.query(
        `
        SELECT
            id,
            goal_type,
            target_value,
            start_date::text AS start_date,
            end_date::text AS end_date
        FROM fitness_goals
        WHERE user_id = $1
          AND start_date <= CURRENT_DATE
          AND (
              end_date IS NULL
              OR end_date >= CURRENT_DATE
          )
        ORDER BY created_at DESC
        `,
        [userId]
    );

    return {
        summary: result.rows[0],
        recentWorkouts: recentWorkouts.rows,
        activeGoals: activeGoals.rows
    };
};