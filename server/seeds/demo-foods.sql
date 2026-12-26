-- Synthetic values for local UI testing only.
INSERT INTO foods (name, calories_per_100g, protein_per_100g, carbs_per_100g, fats_per_100g)
SELECT * FROM (VALUES
    ('Demo rice', 130, 2.5, 28, 0.4),
    ('Demo dal', 110, 7, 16, 2),
    ('Demo curd', 60, 3, 5, 3),
    ('Demo paneer', 260, 18, 2, 20)
) AS sample(label, calories, protein, carbs, fats)
WHERE NOT EXISTS (SELECT 1 FROM foods WHERE lower(name) = lower(sample.label));
