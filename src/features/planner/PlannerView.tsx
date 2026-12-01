import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { PageHeader } from '@/components'
import { db } from '@/db'
import { aggregateIngredients } from '@/lib/aggregateIngredients'
import { nutritionCoverage } from '@/lib/nutritionCoverage'
import { DateStrip } from './DateStrip'
import { IngredientTotalsList } from './IngredientTotalsList'
import { NutritionChecklist } from './NutritionChecklist'
import { SlotSection } from './SlotSection'

export function PlannerView() {
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))

  const slots = useLiveQuery(() => db.slots.orderBy('order').toArray(), []) ?? []
  const categories =
    useLiveQuery(() => db.categories.orderBy('order').toArray(), []) ?? []
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? []
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const entries =
    useLiveQuery(() => db.planEntries.where('date').equals(date).toArray(), [date]) ??
    []

  const ingredientsById = useMemo(
    () => new Map(ingredients.map((item) => [item.id, item])),
    [ingredients],
  )
  const mealsById = useMemo(() => new Map(meals.map((item) => [item.id, item])), [meals])

  const coverage = useMemo(
    () => nutritionCoverage(entries, mealsById, ingredientsById, categories),
    [entries, mealsById, ingredientsById, categories],
  )

  const dayMeals = useMemo(() => {
    const list = entries
      .filter((entry) => entry.status !== 'discarded')
      .map((entry) => mealsById.get(entry.mealId))
      .filter((meal): meal is NonNullable<typeof meal> => Boolean(meal))
    return list
  }, [entries, mealsById])

  const dayTotals = useMemo(
    () => aggregateIngredients(dayMeals, ingredientsById),
    [dayMeals, ingredientsById],
  )

  const entriesBySlot = useMemo(() => {
    const map = new Map<string, typeof entries>()
    for (const slot of slots) map.set(slot.id, [])
    for (const entry of entries) {
      const list = map.get(entry.slotId) ?? []
      list.push(entry)
      map.set(entry.slotId, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.serveAt.localeCompare(b.serveAt))
    }
    return map
  }, [entries, slots])

  return (
    <div className="pb-6">
      <PageHeader title="Planar" icon={CalendarDays} />
      <DateStrip value={date} onChange={setDate} />
      <div className="space-y-5">
        <NutritionChecklist coverage={coverage} />

        {slots.map((slot) => (
          <SlotSection
            key={slot.id}
            slot={slot}
            entries={entriesBySlot.get(slot.id) ?? []}
            mealsById={mealsById}
            ingredientsById={ingredientsById}
          />
        ))}

        <section className="mx-4">
          <h2 className="mb-2 text-base font-bold text-ink">Shopping / Prep list</h2>
          <IngredientTotalsList
            title="All ingredients today"
            items={dayTotals}
            defaultOpen
          />
        </section>

        {entries.length === 0 ? (
          <p className="px-6 text-center text-sm text-muted">
            No meals planned for this day. Add meals from the Meal or Ingredients tab.
          </p>
        ) : null}
      </div>
    </div>
  )
}
