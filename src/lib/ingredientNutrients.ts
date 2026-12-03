import type { Ingredient, Nutrient } from '@/db'

/** Union of nutrient ids from the given ingredients (order preserved by first appearance). */
export function collectNutrientIds(
  ingredients: Array<Pick<Ingredient, 'nutrientIds'> | undefined | null>,
): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const ingredient of ingredients) {
    for (const id of ingredient?.nutrientIds ?? []) {
      if (!id || seen.has(id)) continue
      seen.add(id)
      out.push(id)
    }
  }
  return out
}

/** Resolve nutrient rows for ids, sorted by nutrient.order then name. */
export function resolveNutrients(
  nutrientIds: string[],
  nutrientsById: Map<string, Nutrient>,
): Nutrient[] {
  return nutrientIds
    .map((id) => nutrientsById.get(id))
    .filter((n): n is Nutrient => Boolean(n))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
}
