import type { Ingredient, Meal, Nutrient } from '@/db'
import { collectNutrientIds, resolveNutrients } from './ingredientNutrients'

/** Unique ingredient ids for a meal (mains first, then other). */
export function mealIngredientIds(
  meal: Pick<Meal, 'mainIngredientIds' | 'otherIngredients'>,
): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const id of meal.mainIngredientIds) {
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  for (const row of meal.otherIngredients) {
    const id = row.ingredientId
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

/**
 * Meal nutrients = union of nutrient tags on linked ingredients
 * (main + other), resolved/sorted via the shared nutrients catalog.
 */
export function nutrientsForMeal(
  meal: Pick<Meal, 'mainIngredientIds' | 'otherIngredients'>,
  ingredientsById: Map<string, Pick<Ingredient, 'nutrientIds'>>,
  nutrientsById: Map<string, Nutrient>,
): Nutrient[] {
  const ingredients = mealIngredientIds(meal).map((id) => ingredientsById.get(id))
  return resolveNutrients(collectNutrientIds(ingredients), nutrientsById)
}
