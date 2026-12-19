import pool from "../db";

type MealEntryInput = {
    foodId: number;
    quantityGrams: number;
};

export const createMeal = async (
    userId: number,
    name: string,
    mealType: string | undefined,
    consumedAt: string | undefined,
    entries: MealEntryInput[]
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Create meal
        const mealResult = await client.query(
            `INSERT INTO meals (
                user_id,
                name,
                meal_type,
                consumed_at
            )
            VALUES ($1, $2, $3, COALESCE($4::timestamptz, NOW()))
            RETURNING
                id,
                name,
                meal_type,
                consumed_at,
                created_at`,
            [
                userId,
                name,
                mealType ?? null,
                consumedAt ?? null
            ]
        );

        const meal = mealResult.rows[0];

        const createdEntries = [];

        for (const entry of entries) {
            // Verify food exists
            const foodResult = await client.query(
                `SELECT id
                 FROM foods
                 WHERE id = $1`,
                [entry.foodId]
            );

            if (foodResult.rows.length === 0) {
                throw new Error(
                    `Food ${entry.foodId} not found`
                );
            }

            const entryResult = await client.query(
                `INSERT INTO meal_entries (
                    meal_id,
                    food_id,
                    quantity_grams
                )
                VALUES ($1, $2, $3)
                RETURNING
                    id,
                    meal_id,
                    food_id,
                    quantity_grams`,
                [
                    meal.id,
                    entry.foodId,
                    entry.quantityGrams
                ]
            );

            createdEntries.push(entryResult.rows[0]);
        }

        await client.query("COMMIT");

        return {
            meal,
            entries: createdEntries
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const findMealsByUserId = async (userId: number) => {
    const result = await pool.query(
        `SELECT
            m.id AS meal_id,
            m.name AS meal_name,
            m.meal_type,
            m.consumed_at,

            me.id AS entry_id,
            me.quantity_grams,

            f.id AS food_id,
            f.name AS food_name,
            f.calories_per_100g,
            f.protein_per_100g,
            f.carbs_per_100g,
            f.fats_per_100g

         FROM meals m

         LEFT JOIN meal_entries me
             ON me.meal_id = m.id

         LEFT JOIN foods f
             ON f.id = me.food_id

         WHERE m.user_id = $1

         ORDER BY m.consumed_at DESC, me.id`,
        [userId]
    );

    return result.rows;
};
