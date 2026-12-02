import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { ChevronDown, ChevronRight, Plus, Soup } from 'lucide-react'
import { format } from 'date-fns'
import { AppTabHeader } from '@/components'
import { db, type MealStatus } from '@/db'
import { isDueOn } from '@/features/care/careRecurrence'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { FeedingCard } from './FeedingCard'
import { SaveFeedingForm } from './SaveFeedingForm'

const ACTIVE_STATUSES: MealStatus[] = ['cooked', 'feeding']
const SERVED_STATUSES: MealStatus[] = ['fed']

export function FeedingView() {
  const settings = useAppSettings()
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [servedOpen, setServedOpen] = useState(false)
  const [combineMode, setCombineMode] = useState(false)
  const [combineIds, setCombineIds] = useState<string[]>([])

  useEffect(() => {
    if (settings.customizeTab === 'feeding') {
      setCombineMode(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const planEntries =
    useLiveQuery(
      () =>
        db.planEntries
          .where('status')
          .anyOf([...ACTIVE_STATUSES, ...SERVED_STATUSES])
          .toArray(),
      [],
    ) ?? []
  const feedingEntries = useLiveQuery(() => db.feedingEntries.toArray(), []) ?? []
  const supplements = useLiveQuery(() => db.supplements.toArray(), []) ?? []
  const today = format(new Date(), 'yyyy-MM-dd')
  const careLogs =
    useLiveQuery(
      () => db.careLogs.where('date').equals(today).toArray(),
      [today],
    ) ?? []

  const mealsById = useMemo(() => new Map(meals.map((meal) => [meal.id, meal])), [meals])
  const q = query.trim().toLowerCase()

  const activePlans = useMemo(() => {
    return planEntries
      .filter((e) => ACTIVE_STATUSES.includes(e.status) && !e.combinedFeedingId)
      .filter((e) => {
        if (!q) return true
        const meal = mealsById.get(e.mealId)
        return meal?.name.toLowerCase().includes(q)
      })
      .sort((a, b) => b.serveAt.localeCompare(a.serveAt))
  }, [planEntries, mealsById, q])

  const servedPlans = useMemo(() => {
    return planEntries
      .filter((e) => SERVED_STATUSES.includes(e.status) && !e.combinedFeedingId)
      .filter((e) => {
        if (!q) return true
        const meal = mealsById.get(e.mealId)
        return meal?.name.toLowerCase().includes(q)
      })
      .sort((a, b) => b.serveAt.localeCompare(a.serveAt))
  }, [planEntries, mealsById, q])

  const unplanned = useMemo(() => {
    return feedingEntries
      .filter((e) => e.status !== 'discarded')
      .filter((e) => !q || e.name.toLowerCase().includes(q))
      .sort((a, b) => b.serveAt.localeCompare(a.serveAt))
  }, [feedingEntries, q])

  const activeUnplanned = unplanned.filter((e) => e.status !== 'served')
  const servedUnplanned = unplanned.filter((e) => e.status === 'served')

  const supplementRows = useMemo(() => {
    if (!settings.showSupplementsInFeeding) return []
    const now = new Date()
    return supplements
      .filter((s) => !s.paused && isDueOn(s, now))
      .map((s) => {
        const log = careLogs.find((l) => l.kind === 'supplement' && l.itemId === s.id)
        return { supplement: s, done: Boolean(log?.done), at: `${today}T${s.time}:00` }
      })
      .filter((row) => !q || row.supplement.name.toLowerCase().includes(q))
      .sort((a, b) => a.supplement.time.localeCompare(b.supplement.time))
  }, [supplements, careLogs, settings.showSupplementsInFeeding, today, q])

  const toggleCombine = (id: string) => {
    setCombineIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const combineSelected = async () => {
    if (combineIds.length < 2) return
    const selected = activePlans.filter((e) => combineIds.includes(e.id))
    if (selected.length < 2) return
    const names = selected
      .map((e) => mealsById.get(e.mealId)?.name ?? 'Meal')
      .join(' + ')
    const feedingId = crypto.randomUUID()
    const earliest = [...selected].sort((a, b) => a.serveAt.localeCompare(b.serveAt))[0]
    await db.feedingEntries.put({
      id: feedingId,
      date: earliest.date,
      name: names,
      serveAt: earliest.serveAt,
      note: '',
      status: 'ready',
      isUnplanned: false,
      sourcePlanEntryIds: selected.map((e) => e.id),
    })
    await db.transaction('rw', db.planEntries, async () => {
      await Promise.all(
        selected.map((e) => db.planEntries.update(e.id, { combinedFeedingId: feedingId })),
      )
    })
    setCombineIds([])
    setCombineMode(false)
  }

  const toggleSupplement = async (supplementId: string, done: boolean) => {
    const existing = careLogs.find(
      (l) => l.kind === 'supplement' && l.itemId === supplementId,
    )
    if (existing) {
      await db.careLogs.update(existing.id, {
        done: !done,
        at: new Date().toISOString(),
      })
    } else {
      await db.careLogs.put({
        id: crypto.randomUUID(),
        kind: 'supplement',
        itemId: supplementId,
        date: today,
        done: true,
        at: new Date().toISOString(),
      })
    }
  }

  const hasContent =
    activePlans.length > 0 ||
    activeUnplanned.length > 0 ||
    servedPlans.length > 0 ||
    servedUnplanned.length > 0 ||
    supplementRows.length > 0

  return (
    <div className="pb-24">
      <AppTabHeader
        title="Feeding"
        icon={Soup}
        searchQuery={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search feedings"
      />

      <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white"
        >
          <Plus className="size-4" />
          Save new feeding
        </button>
        <button
          type="button"
          onClick={() => {
            setCombineMode((v) => !v)
            setCombineIds([])
          }}
          className={[
            'rounded-full px-3 py-2 text-xs font-semibold',
            combineMode
              ? 'bg-primary text-white'
              : 'border border-border bg-surface text-ink',
          ].join(' ')}
        >
          {combineMode ? 'Cancel combine' : 'Combine meals'}
        </button>
        {combineMode && combineIds.length >= 2 ? (
          <button
            type="button"
            onClick={() => void combineSelected()}
            className="rounded-full bg-success px-3 py-2 text-xs font-semibold text-white"
          >
            Combine ({combineIds.length})
          </button>
        ) : null}
      </div>

      <div className="space-y-4 px-4 pt-4">
        {!hasContent ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface px-4 py-8 text-center shadow-sm">
            <p className="text-sm text-muted">
              No cooked meals yet. Mark a meal as Cooked on the Planar tab, or save an unplanned
              feeding.
            </p>
            <Link
              to="/planar"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Go to Planar
            </Link>
          </div>
        ) : null}

        {supplementRows.map(({ supplement, done }) => (
          <button
            key={supplement.id}
            type="button"
            onClick={() => void toggleSupplement(supplement.id, done)}
            className="flex w-full items-center justify-between rounded-2xl bg-lilac px-4 py-3 text-left shadow-sm"
          >
            <span>
              <span className="block text-sm font-semibold text-ink">{supplement.name}</span>
              <span className="text-xs text-muted">
                {supplement.amount} · {supplement.time}
              </span>
            </span>
            <span
              className={[
                'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase',
                done ? 'bg-success text-white' : 'bg-surface text-muted',
              ].join(' ')}
            >
              {done ? 'Taken' : 'Due'}
            </span>
          </button>
        ))}

        {activeUnplanned.map((entry) => (
          <FeedingCard key={entry.id} mode="feedingEntry" feedingEntry={entry} />
        ))}

        {activePlans.map((entry) => (
          <FeedingCard
            key={entry.id}
            mode="plan"
            entry={entry}
            meal={mealsById.get(entry.mealId)}
            combineMode={combineMode}
            combineSelected={combineIds.includes(entry.id)}
            onToggleCombine={() => toggleCombine(entry.id)}
          />
        ))}

        {servedPlans.length + servedUnplanned.length > 0 ? (
          <section className="rounded-2xl bg-surface shadow-sm">
            <button
              type="button"
              onClick={() => setServedOpen((v) => !v)}
              className="flex w-full items-center gap-2 px-4 py-3 text-left"
            >
              {servedOpen ? (
                <ChevronDown className="size-4 text-muted" />
              ) : (
                <ChevronRight className="size-4 text-muted" />
              )}
              <span className="flex-1 text-sm font-bold text-ink">
                Served ({servedPlans.length + servedUnplanned.length})
              </span>
            </button>
            {servedOpen ? (
              <div className="space-y-3 border-t border-border px-3 pb-3 pt-3">
                {servedUnplanned.map((entry) => (
                  <FeedingCard key={entry.id} mode="feedingEntry" feedingEntry={entry} />
                ))}
                {servedPlans.map((entry) => (
                  <FeedingCard
                    key={entry.id}
                    mode="plan"
                    entry={entry}
                    meal={mealsById.get(entry.mealId)}
                  />
                ))}
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      <SaveFeedingForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  )
}
