-- Safe to re-run. Existing catalogue rows are left intact.
INSERT INTO exercises (name, muscle_group, equipment) VALUES
    ('Squat', 'Legs', 'Barbell'),
    ('Bench Press', 'Chest', 'Barbell'),
    ('Deadlift', 'Posterior chain', 'Barbell'),
    ('Pull-up', 'Back', 'Pull-up bar'),
    ('Push-up', 'Chest', 'Bodyweight'),
    ('Overhead Press', 'Shoulders', 'Barbell'),
    ('Dumbbell Row', 'Back', 'Dumbbell'),
    ('Lunge', 'Legs', 'Bodyweight'),
    ('Biceps Curl', 'Arms', 'Dumbbell'),
    ('Triceps Pushdown', 'Arms', 'Cable'),
    ('Lat Pulldown', 'Back', 'Cable'),
    ('Crunch', 'Core', 'Bodyweight')
ON CONFLICT DO NOTHING;
