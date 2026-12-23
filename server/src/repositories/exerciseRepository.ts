import pool from "../db";

export const findActiveExercises = async () => {
  const result = await pool.query(
    `SELECT id, name, muscle_group, equipment
     FROM exercises
     WHERE is_active = TRUE
     ORDER BY name`
  );

  return result.rows;
};