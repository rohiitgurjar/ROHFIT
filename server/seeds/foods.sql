-- USDA FoodData Central, SR Legacy. Values per 100 g of the food as described.
-- https://fdc.nal.usda.gov/food-details/<source_ref>/nutrients
-- Reference estimates; recipes and packaged products differ.
-- Deliberately use descriptions that specify preparation and do not imply a particular mess recipe.
INSERT INTO foods (name, calories_per_100g, protein_per_100g, carbs_per_100g, fats_per_100g, source_ref)
VALUES
    ('White rice, cooked (long grain)', 130, 2.69, 28.17, 0.28, 168878),
    ('Lentils (dal), boiled, no salt', 116, 9.02, 20.13, 0.38, 172421),
    ('Chickpeas (chana), boiled, no salt', 164, 8.86, 27.42, 2.59, 173757),
    ('Banana, raw', 89, 1.09, 22.84, 0.33, 173944),
    ('Egg, whole, hard-boiled', 155, 12.58, 1.12, 10.61, 173424),
    ('Milk, whole, 3.25% fat', 61, 3.15, 4.80, 3.25, 171265),
    ('Plain whole-milk yogurt', 61, 3.47, 4.66, 3.25, 171284),
    ('Oats, dry', 389, 16.89, 66.27, 6.90, 169705),
    ('Roti / chapati, commercial plain', 297, 11.20, 46.40, 7.45, 171844)
ON CONFLICT DO NOTHING;
