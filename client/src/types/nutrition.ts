export type Nutrients = { calories: number; protein: number; carbs: number; fats: number };
export type Food = {
  id: number;
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatsPer100g: number;
  source: "personal" | "reference" | "shared";
  sourceRef: number | null;
};
export type MealEntry = { id: number; food: Food; quantityGrams: number; nutrition: Nutrients };
export type Meal = {
  id: number; name: string; mealType: string | null; consumedAt: string; entries: MealEntry[]; totals: Nutrients;
};
export type FoodResponse = { success: boolean; data: Food[] };
export type MealsResponse = { success: boolean; data: Meal[]; totals: Nutrients };

export const emptyNutrients = (): Nutrients => ({ calories: 0, protein: 0, carbs: 0, fats: 0 });
export function nutritionFor(food: Food, grams: number): Nutrients {
  const scale = Number.isFinite(grams) && grams > 0 ? grams / 100 : 0;
  return {
    calories: food.caloriesPer100g * scale, protein: food.proteinPer100g * scale,
    carbs: food.carbsPer100g * scale, fats: food.fatsPer100g * scale,
  };
}
export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return { calories: a.calories + b.calories, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fats: a.fats + b.fats };
}
export function displayNutrient(n: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(n);
}
export const mealTypes = ["breakfast", "lunch", "dinner", "snack", "other"] as const;
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
