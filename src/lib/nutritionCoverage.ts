import type { Category, Ingredient, Meal, PlanEntry } from '@/db'

export interface CategoryCoverage {
  categoryId: string
  name: string
  order: number
  covered: boolean
}

export interface NutritionCoverageOptions {
  /** When true, only meals marked fed count (Feeding tab — actually eaten). */
  eatenOnly?: boolean
}

/**
 * Daily nutrition checklist: a category is covered when any non-discarded
 * meal that day includes an ingredient from that category (main or other).
 */
export function nutritionCoverage(
  entries: PlanEntry[],
  mealsById: Map<string, Meal>,
  ingredientsById: Map<string, Ingredient>,
  categories: Category[],
  options?: NutritionCoverageOptions,
): CategoryCoverage[] {
  const covered = new Set<string>()

  for (const entry of entries) {
    if (entry.status === 'discarded') continue
    if (options?.eatenOnly && entry.status !== 'fed') continue
    const meal = mealsById.get(entry.mealId)
    if (!meal) continue

    for (const id of meal.mainIngredientIds) {
      const ingredient = ingredientsById.get(id)
      if (ingredient) covered.add(ingredient.categoryId)
    }
    for (const other of meal.otherIngredients) {
      const ingredient = ingredientsById.get(other.ingredientId)
      if (ingredient) covered.add(ingredient.categoryId)
    }
  }

  return [...categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      categoryId: category.id,
      name: category.name,
      order: category.order,
      covered: covered.has(category.id),
    }))
}
