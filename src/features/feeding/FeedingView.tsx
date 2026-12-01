import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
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
    <div className="pb-24">
      <PageHeader title="Feeding" icon={Soup} />
      <div className="space-y-4 px-4 pt-4">
        {ordered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface px-4 py-8 text-center shadow-sm">
            <p className="text-sm text-muted">
              No cooked meals yet. Mark a meal as Cooked on the Planar tab to start feeding.
            </p>
            <Link
              to="/planar"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Go to Planar
            </Link>
          </div>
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
