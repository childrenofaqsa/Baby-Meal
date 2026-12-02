import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { Ingredient, Meal, PlanEntry, Slot } from '@/db'
import { aggregateIngredients } from '@/lib/aggregateIngredients'
import { IngredientTotalsList } from './IngredientTotalsList'
import { PlanMealCard } from './PlanMealCard'

interface SlotSectionProps {
  slot: Slot
  entries: PlanEntry[]
  mealsById: Map<string, Meal>
  ingredientsById: Map<string, Ingredient>
  /** When true, force the section open (e.g. customize mode). */
  forceOpen?: boolean
}

export function SlotSection({
  slot,
  entries,
  mealsById,
  ingredientsById,
  forceOpen = false,
}: SlotSectionProps) {
  // null = no user choice yet; follows "open if has entries" (entries load async).
  const [userOpen, setUserOpen] = useState<boolean | null>(null)
  const open = userOpen ?? entries.length > 0

  useEffect(() => {
    if (forceOpen) setUserOpen(true)
  }, [forceOpen])

  const meals = entries
    .filter((entry) => entry.status !== 'discarded')
    .map((entry) => mealsById.get(entry.mealId))
    .filter((meal): meal is Meal => Boolean(meal))
  const totals = aggregateIngredients(meals, ingredientsById)
  const Chevron = open ? ChevronDown : ChevronRight

  return (
    <section className="mx-4 space-y-3">
      <button
        type="button"
        onClick={() => setUserOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl py-1 text-left"
      >
        <span className="flex items-center gap-1.5">
          <Chevron className="size-5 text-primary" />
          <h2 className="text-base font-bold text-ink">{slot.name}</h2>
          {entries.length > 0 ? (
            <span className="rounded-full bg-lilac-soft px-2 py-0.5 text-xs font-semibold text-primary">
              {entries.length}
            </span>
          ) : null}
        </span>
        <span className="text-xs text-muted">{slot.defaultTime}</span>
      </button>

      {!open ? null : entries.length === 0 ? (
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
