import { format, parseISO } from 'date-fns'
import { CheckCircle2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Meal, type PlanEntry } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface FeedingRowProps {
  entry: PlanEntry
  meal?: Meal
}

function FeedingRow({ entry, meal }: FeedingRowProps) {
  const src = useMediaUrl(meal?.imageUrl, meal?.imageBlob)
  const when = entry.servedAt ?? entry.serveAt
  const amount =
    entry.amount != null ? `${entry.amount} ${entry.unit ?? 'g'}` : '—'

  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface px-3 py-2.5 shadow-sm">
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-lilac">
        {src ? (
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          <span className="text-xs font-semibold text-primary">Meal</span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted">
          {format(parseISO(when), 'MMM d, yyyy • h:mm a')}
        </p>
        <p className="truncate text-sm font-semibold text-ink">
          {meal?.name ?? 'Unknown meal'}
        </p>
        <p className="text-xs text-muted">{amount}</p>
      </div>
      <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
    </li>
  )
}

interface FeedingHistoryProps {
  limit?: number
}

export function FeedingHistory({ limit }: FeedingHistoryProps) {
  const rows = useLiveQuery(async () => {
    const entries = await db.planEntries.where('status').equals('fed').toArray()
    entries.sort((a, b) => (b.servedAt ?? b.serveAt).localeCompare(a.servedAt ?? a.serveAt))
    const sliced = limit ? entries.slice(0, limit) : entries
    const mealIds = [...new Set(sliced.map((e) => e.mealId))]
    const meals = await db.meals.bulkGet(mealIds)
    const mealMap = new Map(
      mealIds.map((id, i) => [id, meals[i]]).filter((pair): pair is [string, Meal] => Boolean(pair[1])),
    )
    return sliced.map((entry) => ({ entry, meal: mealMap.get(entry.mealId) }))
  }, [limit])

  if (!rows) {
    return <p className="text-sm text-muted">Loading…</p>
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-muted shadow-sm">
        No fed meals yet. Mark meals as fed in Feeding to see them here.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-2">
      {rows.map(({ entry, meal }) => (
        <FeedingRow key={entry.id} entry={entry} meal={meal} />
      ))}
    </ul>
  )
}
