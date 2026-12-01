import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Soup } from 'lucide-react'
import { PageHeader } from '@/components'
import { db, type MealStatus } from '@/db'
import { FeedingCard } from './FeedingCard'

const FEEDING_STATUSES: MealStatus[] = ['cooked', 'feeding', 'fed', 'discarded']

export function FeedingView() {
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const entries =
    useLiveQuery(
      () => db.planEntries.where('status').anyOf(FEEDING_STATUSES).toArray(),
      [],
    ) ?? []

  const mealsById = useMemo(() => new Map(meals.map((meal) => [meal.id, meal])), [meals])

  const ordered = useMemo(
    () => [...entries].sort((a, b) => b.serveAt.localeCompare(a.serveAt)),
    [entries],
  )

  return (
    <div className="pb-6">
      <PageHeader title="Feeding" icon={Soup} />
      <div className="space-y-4 px-4 pt-4">
        {ordered.length === 0 ? (
          <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted shadow-sm">
            No cooked meals yet. Mark a meal as Cooked on the Planar tab to start feeding.
          </p>
        ) : (
          ordered.map((entry) => (
            <FeedingCard
              key={entry.id}
              entry={entry}
              meal={mealsById.get(entry.mealId)}
            />
          ))
        )}
      </div>
    </div>
  )
}
