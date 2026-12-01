import type { Ingredient, Meal } from '@/db'

export interface AggregatedQuantity {
  qty: number
  unit: string
}

export interface AggregatedIngredient {
  ingredientId: string
  name: string
  imageUrl?: string
  imageBlob?: Blob
  quantities: AggregatedQuantity[]
}

function addQuantity(target: AggregatedQuantity[], qty: number, unit: string) {
  const key = unit.trim().toLowerCase()
  const existing = target.find((item) => item.unit.trim().toLowerCase() === key)
  if (existing) {
    existing.qty += qty
  } else {
    target.push({ qty, unit })
  }
}

/** Totals ingredients across meals (mains counted as portions; others by qty+unit). */
export function aggregateIngredients(
  meals: Meal[],
  ingredientsById: Map<string, Ingredient>,
): AggregatedIngredient[] {
  const map = new Map<string, AggregatedIngredient>()

  const ensure = (ingredientId: string): AggregatedIngredient | null => {
    const existing = map.get(ingredientId)
    if (existing) return existing
    const ingredient = ingredientsById.get(ingredientId)
    if (!ingredient) return null
    const row: AggregatedIngredient = {
      ingredientId,
      name: ingredient.name,
      imageUrl: ingredient.imageUrl,
      imageBlob: ingredient.imageBlob,
      quantities: [],
    }
    map.set(ingredientId, row)
    return row
  }

  for (const meal of meals) {
    for (const id of meal.mainIngredientIds) {
      const row = ensure(id)
      if (row) addQuantity(row.quantities, 1, 'portion')
    }
    for (const other of meal.otherIngredients) {
      const row = ensure(other.ingredientId)
      if (row) addQuantity(row.quantities, other.qty, other.unit)
    }
  }

  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function formatAggregatedQuantities(quantities: AggregatedQuantity[]): string {
  if (quantities.length === 0) return ''
  return quantities
    .map(({ qty, unit }) => {
      const rounded = Number.isInteger(qty) ? String(qty) : qty.toFixed(1)
      return unit ? `${rounded} ${unit}` : rounded
    })
    .join(' + ')
}
