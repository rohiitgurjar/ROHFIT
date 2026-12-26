import type { PoolClient } from "pg";
import pool from "../db";
import type { MealInput } from "../schemas/createMealSchema";
import { AppError } from "../utils/AppError";

async function saveEntries(client: PoolClient, userId: number, mealId: string, entries: MealInput["entries"]) {
    const ids = [...new Set(entries.map(entry => entry.foodId))];
    const visible = await client.query(
        "SELECT id FROM foods WHERE id = ANY($2::int[]) AND (user_id IS NULL OR user_id = $1)",
        [userId, ids]
    );
    if (visible.rowCount !== ids.length) throw new AppError("A selected food is unavailable", 400);

    const result = await client.query(
        `INSERT INTO meal_entries (meal_id, food_id, quantity_grams)
         SELECT $1, food_id, grams FROM unnest($2::int[], $3::numeric[]) AS entry(food_id, grams)
         RETURNING id, meal_id, food_id, quantity_grams`,
        [mealId, entries.map(e => e.foodId), entries.map(e => e.quantityGrams)]
    );
    return result.rows;
}

// Creation and replacement are atomic. An invalid food never leaves partial meal data.
export async function saveMeal(userId: number, input: MealInput, mealId?: number) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const mealResult = mealId === undefined
            ? await client.query(
                `INSERT INTO meals (user_id, name, meal_type, consumed_at)
                 VALUES ($1, $2, $3, COALESCE($4::timestamptz, NOW()))
                 RETURNING id, name, meal_type, consumed_at`,
                [userId, input.name, input.mealType ?? null, input.consumedAt ?? null]
            )
            : await client.query(
                `UPDATE meals SET name = $3, meal_type = COALESCE($4::text, meal_type),
                     consumed_at = COALESCE($5::timestamptz, consumed_at)
                 WHERE id = $2 AND user_id = $1
                 RETURNING id, name, meal_type, consumed_at`,
                [userId, mealId, input.name, input.mealType ?? null, input.consumedAt ?? null]
            );
        const meal = mealResult.rows[0];
        if (!meal) throw new AppError("Meal not found", 404);

        if (mealId !== undefined) await client.query("DELETE FROM meal_entries WHERE meal_id = $1", [meal.id]);
        const entries = await saveEntries(client, userId, meal.id, input.entries);
        await client.query("COMMIT");
        return { meal, entries };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function deleteMeal(userId: number, mealId: number) {
    const result = await pool.query("DELETE FROM meals WHERE id = $2 AND user_id = $1 RETURNING id", [userId, mealId]);
    return result.rowCount === 1;
}

export const findMealsByUserId = async (userId: number, date?: string) => {
    const result = await pool.query(
        `WITH entries AS (
            SELECT m.id AS meal_id, m.name AS meal_name, m.meal_type, m.consumed_at,
                   me.id AS entry_id, me.quantity_grams,
                   f.id AS food_id, f.name AS food_name, f.user_id AS food_user_id, f.source_ref,
                   f.calories_per_100g, f.protein_per_100g, f.carbs_per_100g, f.fats_per_100g,
                   f.calories_per_100g * me.quantity_grams / 100 AS calories,
                   f.protein_per_100g * me.quantity_grams / 100 AS protein,
                   f.carbs_per_100g * me.quantity_grams / 100 AS carbs,
                   f.fats_per_100g * me.quantity_grams / 100 AS fats
            FROM meals m
            LEFT JOIN meal_entries me ON me.meal_id = m.id
            LEFT JOIN foods f ON f.id = me.food_id
            WHERE m.user_id = $1
                AND ($2::date IS NULL OR (m.consumed_at >= $2::date AND m.consumed_at < $2::date + 1))
        )
        SELECT *,
            SUM(calories) OVER (PARTITION BY meal_id) AS meal_calories,
            SUM(protein) OVER (PARTITION BY meal_id) AS meal_protein,
            SUM(carbs) OVER (PARTITION BY meal_id) AS meal_carbs,
            SUM(fats) OVER (PARTITION BY meal_id) AS meal_fats,
            SUM(calories) OVER () AS total_calories,
            SUM(protein) OVER () AS total_protein,
            SUM(carbs) OVER () AS total_carbs,
            SUM(fats) OVER () AS total_fats
        FROM entries ORDER BY consumed_at DESC, meal_id DESC, entry_id`,
        [userId, date ?? null]
    );
    return result.rows;
};
