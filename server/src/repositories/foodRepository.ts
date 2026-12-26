import pool from "../db";

const columns = "id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fats_per_100g, created_at, user_id, source_ref";

export const findFoods = async (userId: number, search?: string) => {
    const result = await pool.query(
        `SELECT ${columns}
         FROM foods
         WHERE (user_id IS NULL OR user_id = $1)
           AND ($2::text IS NULL OR position(lower($2) in lower(name)) > 0)
         ORDER BY (user_id IS NOT NULL) DESC, lower(name), id
         LIMIT 100`,
        [userId, search || null]
    );
    return result.rows;
};

export const findFoodById = async (userId: number, foodId: number) => {
    const result = await pool.query(
        `SELECT ${columns} FROM foods
         WHERE id = $2 AND (user_id IS NULL OR user_id = $1)`,
        [userId, foodId]
    );
    return result.rows[0] ?? null;
};

export const createFood = async (
    userId: number,
    name: string,
    caloriesPer100g: number,
    proteinPer100g: number,
    carbsPer100g: number,
    fatsPer100g: number
) => {
    const result = await pool.query(
        `INSERT INTO foods (
            user_id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fats_per_100g
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${columns}`,
        [userId, name, caloriesPer100g, proteinPer100g, carbsPer100g, fatsPer100g]
    );
    return result.rows[0];
};
