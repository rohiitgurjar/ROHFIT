export function toFood(row: {
    id: string | number; name: string; calories_per_100g: string | number;
    protein_per_100g: string | number; carbs_per_100g: string | number;
    fats_per_100g: string | number; source_ref: number | null; user_id: number | null; created_at?: Date;
}) {
    return {
        id: Number(row.id), name: row.name,
        caloriesPer100g: Number(row.calories_per_100g),
        proteinPer100g: Number(row.protein_per_100g),
        carbsPer100g: Number(row.carbs_per_100g),
        fatsPer100g: Number(row.fats_per_100g),
        source: row.user_id !== null ? "personal" : row.source_ref !== null ? "reference" : "shared",
        sourceRef: row.source_ref,
        createdAt: row.created_at
    };
}
