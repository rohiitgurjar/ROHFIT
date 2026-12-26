import pool from "../db";

export type RecordKind = "water" | "weight";

// These identifiers come exclusively from code, not from request parameters.
const records = {
    water: { table: "water_intake", column: "amount_ml" },
    weight: { table: "weight_records", column: "weight" }
} as const;

export async function saveRecord(kind: RecordKind, userId: number, value: number, recordedAt?: string, id?: number) {
    const { table, column } = records[kind];
    const result = id === undefined
        ? await pool.query(
            `INSERT INTO ${table} (user_id, ${column}, recorded_at)
             VALUES ($1, $2, COALESCE($3::timestamptz, NOW()))
             RETURNING id, ${column} AS value, recorded_at`,
            [userId, value, recordedAt ?? null]
        )
        : await pool.query(
            `UPDATE ${table}
             SET ${column} = $2, recorded_at = COALESCE($3::timestamptz, recorded_at)
             WHERE user_id = $1 AND id = $4
             RETURNING id, ${column} AS value, recorded_at`,
            [userId, value, recordedAt ?? null, id]
        );
    return result.rows[0];
}

export async function listRecords(kind: RecordKind, userId: number, day?: string) {
    const { table, column } = records[kind];
    const result = await pool.query(
        `SELECT id, ${column} AS value, recorded_at FROM ${table}
         WHERE user_id = $1
           AND ($2::date IS NULL OR (recorded_at >= $2::date AND recorded_at < $2::date + 1))
         ORDER BY recorded_at DESC, id DESC`,
        [userId, day ?? null]
    );
    return result.rows;
}

export async function removeRecord(kind: RecordKind, userId: number, id: number) {
    const result = await pool.query(`DELETE FROM ${records[kind].table} WHERE user_id = $1 AND id = $2`, [userId, id]);
    return result.rowCount === 1;
}

type GoalInput = { goalType: string; targetValue: number; startDate: string; endDate?: string | null };

export async function saveGoal(userId: number, input: GoalInput, id?: number) {
    const values = [userId, input.goalType, input.targetValue, input.startDate, input.endDate ?? null];
    const result = id === undefined
        ? await pool.query(
            `INSERT INTO fitness_goals (user_id, goal_type, target_value, start_date, end_date)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, goal_type, target_value, start_date::text, end_date::text, created_at`, values)
        : await pool.query(
            `UPDATE fitness_goals SET goal_type=$2, target_value=$3, start_date=$4, end_date=$5
             WHERE user_id=$1 AND id=$6
             RETURNING id, goal_type, target_value, start_date::text, end_date::text, created_at`, [...values, id]);
    return result.rows[0];
}

export async function listGoals(userId: number) {
    // Count only actual logs from the user's goal period, including both boundary dates.
    // Future-dated workouts never count toward today's progress.
    const result = await pool.query(
        `SELECT g.id, g.goal_type, g.target_value, g.start_date::text, g.end_date::text, g.created_at,
             CASE g.goal_type
                 WHEN 'workouts' THEN (
                     SELECT COUNT(*) FROM workouts w WHERE w.user_id = g.user_id
                       AND COALESCE(w.performed_at,w.created_at) >= g.start_date
                       AND COALESCE(w.performed_at,w.created_at) < LEAST(COALESCE(g.end_date,CURRENT_DATE),CURRENT_DATE) + 1
                 )
                 WHEN 'workout_minutes' THEN (
                     SELECT COALESCE(SUM(w.duration),0) FROM workouts w WHERE w.user_id = g.user_id
                       AND COALESCE(w.performed_at,w.created_at) >= g.start_date
                       AND COALESCE(w.performed_at,w.created_at) < LEAST(COALESCE(g.end_date,CURRENT_DATE),CURRENT_DATE) + 1
                 )
                 WHEN 'water_logged_days' THEN (
                     SELECT COUNT(DISTINCT w.recorded_at::date) FROM water_intake w WHERE w.user_id = g.user_id
                       AND w.recorded_at >= g.start_date
                       AND w.recorded_at < LEAST(COALESCE(g.end_date,CURRENT_DATE),CURRENT_DATE) + 1
                 )
                 ELSE NULL
             END AS progress,
             CURRENT_DATE::text AS today
         FROM fitness_goals g WHERE g.user_id = $1
         ORDER BY g.created_at DESC, g.id DESC`, [userId]);
    return result.rows;
}

export async function removeGoal(userId: number, id: number) {
    const result = await pool.query("DELETE FROM fitness_goals WHERE user_id = $1 AND id = $2", [userId, id]);
    return result.rowCount === 1;
}
