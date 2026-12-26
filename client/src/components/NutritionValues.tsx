import { displayNutrient } from "../types/nutrition";
import type { Nutrients } from "../types/nutrition";

export default function NutritionValues({ values, compact = false }: { values: Nutrients; compact?: boolean }) {
  if (compact) {
    return <span className="meal-values">{displayNutrient(values.calories)} kcal · {displayNutrient(values.protein)} g protein · {displayNutrient(values.carbs)} g carbs · {displayNutrient(values.fats)} g fat</span>;
  }
  return <div className="nutrition-values">
    <div><span>Calories</span><strong>{displayNutrient(values.calories)} <small>kcal</small></strong></div>
    <div><span>Protein</span><strong>{displayNutrient(values.protein)} <small>g</small></strong></div>
    <div><span>Carbs</span><strong>{displayNutrient(values.carbs)} <small>g</small></strong></div>
    <div><span>Fat</span><strong>{displayNutrient(values.fats)} <small>g</small></strong></div>
  </div>;
}
