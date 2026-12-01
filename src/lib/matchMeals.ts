import type { Meal } from '@/db'

/** Meals whose main ingredients intersect the selection, ranked by overlap count. */
export function matchMealsByMainIngredients(
  meals: Meal[],
  selectedIngredientIds: string[],
): Meal[] {
  if (selectedIngredientIds.length === 0) return []

  const selected = new Set(selectedIngredientIds)

  return meals
    .map((meal) => ({
      meal,
      score: meal.mainIngredientIds.filter((id) => selected.has(id)).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.meal.name.localeCompare(b.meal.name) || a.meal.id.localeCompare(b.meal.id),
    )
    .map((entry) => entry.meal)
}
