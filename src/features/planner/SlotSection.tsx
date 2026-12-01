import type { Ingredient, Meal, PlanEntry, Slot } from '@/db'
import { aggregateIngredients } from '@/lib/aggregateIngredients'
import { IngredientTotalsList } from './IngredientTotalsList'
import { PlanMealCard } from './PlanMealCard'

interface SlotSectionProps {
  slot: Slot
  entries: PlanEntry[]
  mealsById: Map<string, Meal>
  ingredientsById: Map<string, Ingredient>
}

export function SlotSection({
  slot,
  entries,
  mealsById,
  ingredientsById,
}: SlotSectionProps) {
  const meals = entries
    .filter((entry) => entry.status !== 'discarded')
    .map((entry) => mealsById.get(entry.mealId))
    .filter((meal): meal is Meal => Boolean(meal))
  const totals = aggregateIngredients(meals, ingredientsById)

  return (
    <section className="mx-4 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-ink">{slot.name}</h2>
        <span className="text-xs text-muted">{slot.defaultTime}</span>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-2xl bg-surface/70 px-3 py-4 text-center text-sm text-muted">
          No meals in this slot
        </p>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <PlanMealCard
              key={entry.id}
              entry={entry}
              meal={mealsById.get(entry.mealId)}
            />
          ))}
          <IngredientTotalsList title={`${slot.name} ingredients`} items={totals} />
        </div>
      )}
    </section>
  )
}
