import pool from "../db";

export const findFoods = async (search?: string) => {
    const result = await pool.query(
        `SELECT
            id,
            name,
            calories_per_100g,
            protein_per_100g,
            carbs_per_100g,
            fats_per_100g,
            created_at
         FROM foods
         WHERE ($1::text IS NULL OR name ILIKE '%' || $1 || '%')
         ORDER BY name`,
        [search ?? null]
    );

    return result.rows;
};

export const findFoodById = async (foodId: number) => {
    const result = await pool.query(
        `SELECT
            id,
            name,
            calories_per_100g,
            protein_per_100g,
            carbs_per_100g,
            fats_per_100g,
            created_at
         FROM foods
         WHERE id = $1`,
        [foodId]
    );

    return result.rows[0] ?? null;
};

export const createFood = async (
    name: string,
    caloriesPer100g: number,
    proteinPer100g: number,
    carbsPer100g: number,
    fatsPer100g: number
) => {
    const result = await pool.query(
        `INSERT INTO foods (
            name,
            calories_per_100g,
            protein_per_100g,
            carbs_per_100g,
            fats_per_100g
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
            id,
            name,
            calories_per_100g,
            protein_per_100g,
            carbs_per_100g,
            fats_per_100g,
            created_at`,
        [
            name,
            caloriesPer100g,
            proteinPer100g,
            carbsPer100g,
            fatsPer100g
        ]
    );

    return result.rows[0];
};