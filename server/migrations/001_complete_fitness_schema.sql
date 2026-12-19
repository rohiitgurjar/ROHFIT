-- =========================================================
-- ROHFIT DATABASE SCHEMA
-- Migration: 001_complete_fitness_schema
-- PostgreSQL
-- =========================================================


-- =========================================================
-- 1. USERS
-- =========================================================
-- This table already exists in your current database.
-- CREATE TABLE IF NOT EXISTS makes this migration safe
-- for a fresh database as well.

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- 2. WORKOUTS
-- =========================================================

CREATE TABLE IF NOT EXISTS workouts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER NOT NULL,

    name VARCHAR(100) NOT NULL,

    type VARCHAR(50) NOT NULL,

    duration INTEGER NOT NULL,

    performed_at TIMESTAMPTZ,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT workouts_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT workouts_duration_check
        CHECK (duration > 0)
);


-- =========================================================
-- 3. ADD NEW COLUMNS TO EXISTING WORKOUTS TABLE
-- =========================================================
-- Your current workouts table already exists.
-- These statements add the new fields without deleting data.

ALTER TABLE workouts
ADD COLUMN IF NOT EXISTS performed_at TIMESTAMPTZ;

ALTER TABLE workouts
ADD COLUMN IF NOT EXISTS notes TEXT;


-- =========================================================
-- 4. WORKOUTS INDEX
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_workouts_user_id
ON workouts(user_id);


-- =========================================================
-- 5. EXERCISES
-- =========================================================
-- Global exercise catalog.
--
-- We don't delete exercises that are already used by workouts.
-- Instead, is_active lets us hide an exercise from new workouts
-- while preserving historical workout data.

CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    muscle_group VARCHAR(50) NOT NULL,

    description TEXT,

    equipment VARCHAR(50),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Exercise names should not accidentally be duplicated.

CREATE UNIQUE INDEX IF NOT EXISTS idx_exercises_name_unique
ON exercises(LOWER(name));


-- =========================================================
-- 6. WORKOUT_EXERCISES
-- =========================================================
-- Connects a workout with exercises.
--
-- Example:
--
-- Workout #10
--   1. Bench Press
--   2. Squat
--   3. Cable Fly
--
-- Duplicate exercises are allowed.
-- order_index determines their position.

CREATE TABLE IF NOT EXISTS workout_exercises (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    workout_id BIGINT NOT NULL,

    exercise_id INTEGER NOT NULL,

    order_index INTEGER NOT NULL,

    CONSTRAINT workout_exercises_workout_fk
        FOREIGN KEY (workout_id)
        REFERENCES workouts(id)
        ON DELETE CASCADE,

    CONSTRAINT workout_exercises_exercise_fk
        FOREIGN KEY (exercise_id)
        REFERENCES exercises(id)
        ON DELETE RESTRICT,

    CONSTRAINT workout_exercises_order_check
        CHECK (order_index > 0),

    CONSTRAINT workout_exercises_unique_order
        UNIQUE (workout_id, order_index)
);


CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout_id
ON workout_exercises(workout_id);

CREATE INDEX IF NOT EXISTS idx_workout_exercises_exercise_id
ON workout_exercises(exercise_id);


-- =========================================================
-- 7. WORKOUT_SETS
-- =========================================================
-- Sets belong to a specific workout_exercise.
--
-- Example:
--
-- Bench Press
--   Set 1 -> 60kg x 10
--   Set 2 -> 60kg x 8
--   Set 3 -> 65kg x 6

CREATE TABLE IF NOT EXISTS workout_sets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    workout_exercise_id BIGINT NOT NULL,

    weight NUMERIC(6,2) NOT NULL DEFAULT 0,

    reps INTEGER NOT NULL,

    set_order INTEGER NOT NULL,

    CONSTRAINT workout_sets_workout_exercise_fk
        FOREIGN KEY (workout_exercise_id)
        REFERENCES workout_exercises(id)
        ON DELETE CASCADE,

    CONSTRAINT workout_sets_weight_check
        CHECK (weight >= 0),

    CONSTRAINT workout_sets_reps_check
        CHECK (reps > 0),

    CONSTRAINT workout_sets_order_check
        CHECK (set_order > 0),

    CONSTRAINT workout_sets_unique_order
        UNIQUE (workout_exercise_id, set_order)
);


CREATE INDEX IF NOT EXISTS idx_workout_sets_workout_exercise_id
ON workout_sets(workout_exercise_id);


-- =========================================================
-- 8. FOODS
-- =========================================================
-- Global food/nutrition catalog.
--
-- Nutritional values are based on 100 grams.

CREATE TABLE IF NOT EXISTS foods (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(150) NOT NULL,

    calories_per_100g NUMERIC(7,2) NOT NULL,

    protein_per_100g NUMERIC(6,2) NOT NULL DEFAULT 0,

    carbs_per_100g NUMERIC(6,2) NOT NULL DEFAULT 0,

    fats_per_100g NUMERIC(6,2) NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT foods_calories_check
        CHECK (calories_per_100g >= 0),

    CONSTRAINT foods_protein_check
        CHECK (protein_per_100g >= 0),

    CONSTRAINT foods_carbs_check
        CHECK (carbs_per_100g >= 0),

    CONSTRAINT foods_fats_check
        CHECK (fats_per_100g >= 0)
);


CREATE INDEX IF NOT EXISTS idx_foods_name
ON foods(name);


-- =========================================================
-- 9. MEALS
-- =========================================================
-- A user creates meals such as:
--
-- Breakfast
-- Lunch
-- Dinner
-- Snack

CREATE TABLE IF NOT EXISTS meals (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER NOT NULL,

    name VARCHAR(100) NOT NULL,

    meal_type VARCHAR(30),

    consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT meals_user_id_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


CREATE INDEX IF NOT EXISTS idx_meals_user_id
ON meals(user_id);


CREATE INDEX IF NOT EXISTS idx_meals_consumed_at
ON meals(consumed_at);


-- =========================================================
-- 10. MEAL_ENTRIES
-- =========================================================
-- Connects a meal with a food.
--
-- Example:
--
-- Breakfast
--   Oats    -> 80g
--   Banana  -> 120g
--   Milk    -> 250g
--
-- quantity_grams is used because our food nutrition
-- information is stored per 100g.

CREATE TABLE IF NOT EXISTS meal_entries (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    meal_id BIGINT NOT NULL,

    food_id INTEGER NOT NULL,

    quantity_grams NUMERIC(8,2) NOT NULL,

    CONSTRAINT meal_entries_meal_fk
        FOREIGN KEY (meal_id)
        REFERENCES meals(id)
        ON DELETE CASCADE,

    CONSTRAINT meal_entries_food_fk
        FOREIGN KEY (food_id)
        REFERENCES foods(id)
        ON DELETE RESTRICT,

    CONSTRAINT meal_entries_quantity_check
        CHECK (quantity_grams > 0)
);


CREATE INDEX IF NOT EXISTS idx_meal_entries_meal_id
ON meal_entries(meal_id);

CREATE INDEX IF NOT EXISTS idx_meal_entries_food_id
ON meal_entries(food_id);


-- =========================================================
-- 11. WATER INTAKE
-- =========================================================
-- Each drinking event becomes a separate record.
--
-- Example:
--
-- 08:00 -> 500 ml
-- 11:30 -> 750 ml
-- 15:00 -> 500 ml

CREATE TABLE IF NOT EXISTS water_intake (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER NOT NULL,

    amount_ml INTEGER NOT NULL,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT water_intake_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT water_intake_amount_check
        CHECK (amount_ml > 0)
);


CREATE INDEX IF NOT EXISTS idx_water_intake_user_id
ON water_intake(user_id);

CREATE INDEX IF NOT EXISTS idx_water_intake_recorded_at
ON water_intake(recorded_at);


-- =========================================================
-- 12. WEIGHT RECORDS
-- =========================================================
-- Historical body-weight measurements.
--
-- Weight is stored in kilograms.

CREATE TABLE IF NOT EXISTS weight_records (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER NOT NULL,

    weight NUMERIC(6,2) NOT NULL,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT weight_records_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT weight_records_weight_check
        CHECK (weight > 0)
);


CREATE INDEX IF NOT EXISTS idx_weight_records_user_id
ON weight_records(user_id);

CREATE INDEX IF NOT EXISTS idx_weight_records_recorded_at
ON weight_records(recorded_at);


-- =========================================================
-- 13. FITNESS GOALS
-- =========================================================

CREATE TABLE IF NOT EXISTS fitness_goals (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER NOT NULL,

    goal_type VARCHAR(50) NOT NULL,

    target_value NUMERIC(10,2) NOT NULL,

    start_date DATE NOT NULL,

    end_date DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fitness_goals_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fitness_goals_target_check
        CHECK (target_value >= 0),

    CONSTRAINT fitness_goals_dates_check
        CHECK (
            end_date IS NULL
            OR end_date >= start_date
        )
);


CREATE INDEX IF NOT EXISTS idx_fitness_goals_user_id
ON fitness_goals(user_id);


-- =========================================================
-- END OF ROHFIT DATABASE SCHEMA
-- =========================================================