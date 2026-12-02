import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { format } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { AppTabHeader } from '@/components'
import { db } from '@/db'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { aggregateIngredients } from '@/lib/aggregateIngredients'
import { nutritionCoverage } from '@/lib/nutritionCoverage'
import { DateStrip } from './DateStrip'
import { IngredientTotalsList } from './IngredientTotalsList'
import { NutritionChecklist } from './NutritionChecklist'
import { SlotSection } from './SlotSection'

export function PlannerView() {
  const settings = useAppSettings()
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [query, setQuery] = useState('')
  const [forceOpen, setForceOpen] = useState(false)

  useEffect(() => {
    if (settings.customizeTab === 'planar') {
      setForceOpen(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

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

  const q = query.trim().toLowerCase()

  const visibleSlots = useMemo(() => {
    const view = slots
      .map((slot) => {
        const all = entriesBySlot.get(slot.id) ?? []
        const list = q
          ? all.filter((e) => mealsById.get(e.mealId)?.name.toLowerCase().includes(q))
          : all
        const complete =
          all.length > 0 &&
          all.every((e) => e.status === 'fed' || e.status === 'discarded')
        return { slot, list, complete }
      })
      .filter((item) => !q || item.list.length > 0)
    if (!settings.moveCompletedTimescopesBelow) return view
    return [...view.filter((v) => !v.complete), ...view.filter((v) => v.complete)]
  }, [slots, entriesBySlot, q, mealsById, settings.moveCompletedTimescopesBelow])

  return (
    <div className="pb-24">
      <AppTabHeader
        title="Planar"
        icon={CalendarDays}
        searchQuery={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search meals today"
      />
      <DateStrip value={date} onChange={setDate} />
      <div className="space-y-5">
        <NutritionChecklist coverage={coverage} />

        {visibleSlots.map(({ slot, list }) => (
          <SlotSection
            key={slot.id}
            slot={slot}
            entries={list}
            mealsById={mealsById}
            ingredientsById={ingredientsById}
            forceOpen={forceOpen}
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
          <div className="flex flex-col items-center gap-3 px-6 text-center">
            <p className="text-sm text-muted">
              No meals planned for this day. Add meals from the Meal or Ingredients tab.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/meal"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
              >
                Go to Meal
              </Link>
              <Link
                to="/ingredients"
                className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
              >
                Go to Ingredients
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
