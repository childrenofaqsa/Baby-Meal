import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, ChevronRight, Plus, Soup } from 'lucide-react'
import { format } from 'date-fns'
import { AppTabHeader } from '@/components'
import { db, type MealStatus, type MealTimeLog, type PlanEntry, type Slot } from '@/db'
import { isCareDone, toggleCareDone } from '@/features/care/careLogs'
import { isDueOn } from '@/features/care/careRecurrence'
import { DateStrip } from '@/features/planner/DateStrip'
import { NutritionChecklist } from '@/features/planner/NutritionChecklist'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { nutritionCoverage } from '@/lib/nutritionCoverage'
import { slotIdForServeTime } from '@/lib/slotByServeTime'
import { combinePlanEntries } from './combineMeals'
import { FeedingCard } from './FeedingCard'
import { MealTimeControls } from './MealTimeControls'
import type { SlotItem } from './mealTimeLog'
import { SaveFeedingForm } from './SaveFeedingForm'

const COOKED_STATUSES: MealStatus[] = ['cooked', 'feeding', 'fed']

const SLOT_STATUS_BADGE: Record<
  NonNullable<MealTimeLog['status']>,
  { label: string; className: string }
> = {
  being_fed: { label: 'Being fed', className: 'bg-lilac text-primary' },
  feeding_completed: { label: 'Completed', className: 'bg-green-100 text-success' },
  discarded: { label: 'Discarded', className: 'bg-red-100 text-danger' },
}

export function FeedingView() {
  const settings = useAppSettings()
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [combineMode, setCombineMode] = useState(false)
  const [combineIds, setCombineIds] = useState<string[]>([])
  const autoCombineLock = useRef(false)

  useEffect(() => {
    if (settings.customizeTab === 'feeding') {
      setCustomizeOpen(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const slots = useLiveQuery(() => db.slots.orderBy('order').toArray(), []) ?? []
  const categories =
    useLiveQuery(() => db.categories.orderBy('order').toArray(), []) ?? []
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? []
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const planEntries =
    useLiveQuery(() => db.planEntries.where('date').equals(date).toArray(), [date]) ?? []
  const feedingEntries =
    useLiveQuery(() => db.feedingEntries.where('date').equals(date).toArray(), [date]) ??
    []
  const mealTimeLogs =
    useLiveQuery(() => db.mealTimeLogs.where('date').equals(date).toArray(), [date]) ?? []
  const supplements = useLiveQuery(() => db.supplements.toArray(), []) ?? []
  const careLogs =
    useLiveQuery(() => db.careLogs.where('date').equals(date).toArray(), [date]) ?? []

  const mealsById = useMemo(() => new Map(meals.map((meal) => [meal.id, meal])), [meals])
  const ingredientsById = useMemo(
    () => new Map(ingredients.map((item) => [item.id, item])),
    [ingredients],
  )
  const mealTimeLogsBySlotId = useMemo(
    () => new Map(mealTimeLogs.map((log) => [log.slotId, log])),
    [mealTimeLogs],
  )
  const q = query.trim().toLowerCase()

  const isSlotDiscarded = (serveAt: string) => {
    const slotId = slotIdForServeTime(serveAt, slots) ?? slots[0]?.id
    if (!slotId) return false
    return mealTimeLogsBySlotId.get(slotId)?.status === 'discarded'
  }

  const visiblePlans = useMemo(() => {
    return planEntries
      .filter((e) => {
        if (e.combinedFeedingId) return false
        if (COOKED_STATUSES.includes(e.status)) return true
        return e.status === 'discarded' && isSlotDiscarded(e.serveAt)
      })
      .filter((e) => {
        if (!q) return true
        const meal = mealsById.get(e.mealId)
        return meal?.name.toLowerCase().includes(q)
      })
  }, [planEntries, mealsById, slots, mealTimeLogsBySlotId, q])

  const visibleFeedings = useMemo(() => {
    return feedingEntries
      .filter((e) => e.status !== 'discarded' || isSlotDiscarded(e.serveAt))
      .filter((e) => !q || e.name.toLowerCase().includes(q))
  }, [feedingEntries, slots, mealTimeLogsBySlotId, q])

  const coverage = useMemo(
    () =>
      nutritionCoverage(planEntries, mealsById, ingredientsById, categories, {
        eatenOnly: true,
      }),
    [planEntries, mealsById, ingredientsById, categories],
  )

  const itemsBySlot = useMemo(() => {
    const map = new Map<string, SlotItem[]>()
    for (const slot of slots) map.set(slot.id, [])

    const push = (slotId: string | null, item: SlotItem) => {
      const id = slotId ?? slots[0]?.id
      if (!id) return
      const list = map.get(id) ?? []
      list.push(item)
      map.set(id, list)
    }

    for (const entry of visiblePlans) {
      push(slotIdForServeTime(entry.serveAt, slots), { kind: 'plan', entry })
    }
    for (const entry of visibleFeedings) {
      push(slotIdForServeTime(entry.serveAt, slots), { kind: 'feeding', entry })
    }

    for (const list of map.values()) {
      list.sort((a, b) => a.entry.serveAt.localeCompare(b.entry.serveAt))
    }
    return map
  }, [slots, visiblePlans, visibleFeedings])

  const visibleSlots = useMemo(() => {
    const view = slots.map((slot) => {
      const list = itemsBySlot.get(slot.id) ?? []
      const log = mealTimeLogsBySlotId.get(slot.id)
      const complete =
        log?.status === 'feeding_completed' ||
        log?.status === 'discarded' ||
        (list.length > 0 &&
          list.every((item) =>
            item.kind === 'plan'
              ? item.entry.status === 'fed'
              : item.entry.status === 'served',
          ))
      return { slot, list, log, complete }
    })
    if (!settings.moveCompletedTimescopesBelow) return view
    return [...view.filter((v) => !v.complete), ...view.filter((v) => v.complete)]
  }, [slots, itemsBySlot, mealTimeLogsBySlotId, settings.moveCompletedTimescopesBelow])

  const supplementRows = useMemo(() => {
    if (!settings.showSupplementsInFeeding) return []
    const now = new Date()
    return supplements
      .filter((s) => {
        if (customizeOpen) return true
        if (s.paused && !settings.showPausedItems) return false
        return isDueOn(s, now)
      })
      .map((s) => ({
        supplement: s,
        done: isCareDone(careLogs, 'supplement', s.id),
      }))
      .filter((row) => !q || row.supplement.name.toLowerCase().includes(q))
      .sort((a, b) => a.supplement.time.localeCompare(b.supplement.time))
  }, [
    supplements,
    careLogs,
    settings.showSupplementsInFeeding,
    settings.showPausedItems,
    customizeOpen,
    q,
  ])

  useEffect(() => {
    if (!settings.autoCombineCookedMeals || autoCombineLock.current || slots.length === 0) {
      return
    }

    const cookedBySlot = new Map<string, PlanEntry[]>()
    for (const entry of visiblePlans) {
      if (entry.status !== 'cooked') continue
      const slotId = slotIdForServeTime(entry.serveAt, slots)
      if (!slotId) continue
      const list = cookedBySlot.get(slotId) ?? []
      list.push(entry)
      cookedBySlot.set(slotId, list)
    }

    const batches = [...cookedBySlot.values()].filter((list) => list.length >= 2)
    if (batches.length === 0) return

    autoCombineLock.current = true
    void (async () => {
      try {
        for (const batch of batches) {
          await combinePlanEntries(batch, mealsById)
        }
      } finally {
        autoCombineLock.current = false
      }
    })()
  }, [settings.autoCombineCookedMeals, visiblePlans, slots, mealsById])

  const toggleCombine = (id: string) => {
    setCombineIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const beginCombine = (id: string) => {
    setCombineMode(true)
    setCombineIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const cancelCombine = () => {
    setCombineMode(false)
    setCombineIds([])
  }

  const combineSelected = async () => {
    if (combineIds.length < 2) return
    const selected = visiblePlans.filter((e) => combineIds.includes(e.id))
    if (selected.length < 2) return
    await combinePlanEntries(selected, mealsById)
    cancelCombine()
  }

  const toggleSupplement = async (supplementId: string, done: boolean) => {
    await toggleCareDone('supplement', supplementId, date, done)
  }

  return (
    <div className="pb-24">
      <AppTabHeader
        title="Feeding"
        icon={Soup}
        searchQuery={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search feedings"
      />
      <DateStrip value={date} onChange={setDate} />

      <div className="flex flex-wrap items-center gap-2 px-4 pt-1">
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white"
        >
          <Plus className="size-4" />
          Save new feeding
        </button>
        {combineMode ? (
          <>
            <button
              type="button"
              onClick={cancelCombine}
              className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            {combineIds.length >= 2 ? (
              <button
                type="button"
                onClick={() => void combineSelected()}
                className="rounded-full bg-success px-3 py-2 text-xs font-semibold text-white"
              >
                Combine ({combineIds.length})
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="space-y-5 pt-3">
        <NutritionChecklist coverage={coverage} />

        {supplementRows.map(({ supplement, done }) => (
          <button
            key={supplement.id}
            type="button"
            onClick={() => void toggleSupplement(supplement.id, done)}
            className="mx-4 flex w-[calc(100%-2rem)] items-center justify-between rounded-2xl bg-lilac px-4 py-3 text-left shadow-sm"
          >
            <span>
              <span className="block text-sm font-semibold text-ink">{supplement.name}</span>
              <span className="text-xs text-muted">
                {supplement.amount} · {supplement.time}
                {supplement.paused ? ' · Paused' : ''}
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

        {visibleSlots.map(({ slot, list, log }) => (
          <FeedingSlotSection
            key={slot.id}
            date={date}
            slot={slot}
            items={list}
            log={log}
            mealsById={mealsById}
            forceOpen={customizeOpen}
            combineMode={combineMode}
            combineIds={combineIds}
            onToggleCombine={toggleCombine}
            onLongPressCombine={beginCombine}
          />
        ))}
      </div>

      <SaveFeedingForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  )
}

function FeedingSlotSection({
  date,
  slot,
  items,
  log,
  mealsById,
  forceOpen,
  combineMode,
  combineIds,
  onToggleCombine,
  onLongPressCombine,
}: {
  date: string
  slot: Slot
  items: SlotItem[]
  log?: MealTimeLog
  mealsById: Map<string, import('@/db').Meal>
  forceOpen: boolean
  combineMode: boolean
  combineIds: string[]
  onToggleCombine: (id: string) => void
  onLongPressCombine: (id: string) => void
}) {
  const [userOpen, setUserOpen] = useState<boolean | null>(null)
  const hasLogData = Boolean(
    log && (log.status || log.photos.length > 0 || log.note.trim().length > 0),
  )
  const open = userOpen ?? (items.length > 0 || hasLogData)

  useEffect(() => {
    if (forceOpen) setUserOpen(true)
  }, [forceOpen])

  const Chevron = open ? ChevronDown : ChevronRight
  const badge = log?.status ? SLOT_STATUS_BADGE[log.status] : null

  return (
    <section className="mx-4 space-y-3">
      <button
        type="button"
        onClick={() => setUserOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl py-1 text-left"
      >
        <span className="flex flex-wrap items-center gap-1.5">
          <Chevron className="size-5 text-primary" />
          <h2 className="text-base font-bold text-ink">{slot.name}</h2>
          {items.length > 0 ? (
            <span className="rounded-full bg-lilac-soft px-2 py-0.5 text-xs font-semibold text-primary">
              {items.length}
            </span>
          ) : null}
          {badge ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
            >
              {badge.label}
            </span>
          ) : null}
        </span>
        <span className="text-xs text-muted">{slot.defaultTime}</span>
      </button>

      {open && (items.length > 0 || hasLogData || userOpen === true) ? (
        <div className="space-y-3">
          {items.length > 0 ? (
            <div className="space-y-3">
              {items.map((item) =>
                item.kind === 'feeding' ? (
                  <FeedingCard
                    key={item.entry.id}
                    mode="feedingEntry"
                    feedingEntry={item.entry}
                  />
                ) : (
                  <FeedingCard
                    key={item.entry.id}
                    mode="plan"
                    entry={item.entry}
                    meal={mealsById.get(item.entry.mealId)}
                    combineMode={combineMode}
                    combineSelected={combineIds.includes(item.entry.id)}
                    onToggleCombine={() => onToggleCombine(item.entry.id)}
                    onLongPressCombine={() => onLongPressCombine(item.entry.id)}
                  />
                ),
              )}
            </div>
          ) : (
            <p className="rounded-2xl bg-surface/60 px-3 py-2 text-xs text-muted">
              No meals scheduled for this mealtime.
            </p>
          )}

          <MealTimeControls date={date} slotId={slot.id} items={items} log={log} />
        </div>
      ) : null}
    </section>
  )
}
