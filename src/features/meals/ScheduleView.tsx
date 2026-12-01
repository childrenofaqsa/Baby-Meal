import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router'
import { format } from 'date-fns'
import { ChevronLeft } from 'lucide-react'
import { MediaThumb } from '@/components'
import { db, type Meal, type PlanEntry, type Slot } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'
import { useSelectionStore } from '@/stores/selectionStore'

interface MealScheduleDraft {
  mealId: string
  date: string
  slotId: string
  serveTime: string
}

function todayIsoDate() {
  return format(new Date(), 'yyyy-MM-dd')
}

function ScheduleMealThumb({ meal }: { meal: Meal }) {
  const src = useMediaUrl(meal.imageUrl, meal.imageBlob)
  return (
    <MediaThumb
      src={src}
      alt={meal.name}
      className="size-12 rounded-full bg-lilac text-primary"
      iconClassName="size-4"
    />
  )
}

export function ScheduleView() {
  const navigate = useNavigate()
  const selectedMealIds = useSelectionStore((s) => s.selectedMealIds)
  const source = useSelectionStore((s) => s.source)
  const resetSelection = useSelectionStore((s) => s.resetSelection)

  const meals = useLiveQuery(() => db.meals.toArray(), [])
  const slots = useLiveQuery(() => db.slots.orderBy('order').toArray(), [])

  const safeEntry = source === 'ingredients' ? '/ingredients' : '/meal'

  useEffect(() => {
    if (selectedMealIds.length === 0) {
      void navigate(safeEntry, { replace: true })
    }
  }, [selectedMealIds.length, safeEntry, navigate])

  const selectedMeals = useMemo(() => {
    const map = new Map((meals ?? []).map((m) => [m.id, m]))
    return selectedMealIds.map((id) => map.get(id)).filter((m): m is Meal => Boolean(m))
  }, [meals, selectedMealIds])

  const orderedSlots = useMemo(() => slots ?? [], [slots])
  const defaultSlot = orderedSlots[0]

  const [draftOverrides, setDraftOverrides] = useState<Record<string, Partial<MealScheduleDraft>>>(
    {},
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const drafts = useMemo(() => {
    if (!defaultSlot) return [] as MealScheduleDraft[]
    return selectedMealIds.map((mealId) => {
      const override = draftOverrides[mealId]
      return {
        mealId,
        date: override?.date ?? todayIsoDate(),
        slotId: override?.slotId ?? defaultSlot.id,
        serveTime: override?.serveTime ?? defaultSlot.defaultTime,
      }
    })
  }, [selectedMealIds, defaultSlot, draftOverrides])

  const slotById = useMemo(() => {
    const map = new Map<string, Slot>()
    for (const slot of orderedSlots) map.set(slot.id, slot)
    return map
  }, [orderedSlots])

  const updateDraft = (mealId: string, patch: Partial<MealScheduleDraft>) => {
    setDraftOverrides((prev) => {
      const current = drafts.find((d) => d.mealId === mealId)
      const next = { ...(prev[mealId] ?? {}), ...current, mealId, ...patch }
      if (patch.slotId && patch.serveTime === undefined) {
        const slot = slotById.get(patch.slotId)
        if (slot) next.serveTime = slot.defaultTime
      }
      return { ...prev, [mealId]: next }
    })
  }

  const handleSave = async () => {
    if (drafts.length === 0) {
      setError('No meals selected.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const entries: PlanEntry[] = drafts.map((draft) => ({
        id: crypto.randomUUID(),
        date: draft.date,
        slotId: draft.slotId,
        mealId: draft.mealId,
        serveAt: `${draft.date}T${draft.serveTime}:00`,
        status: 'will_make',
        remark: '',
      }))
      await db.planEntries.bulkPut(entries)
      resetSelection()
      void navigate('/planar', { replace: true })
    } catch {
      setError('Could not add meals to the plan.')
    } finally {
      setSaving(false)
    }
  }

  if (selectedMealIds.length === 0) {
    return (
      <div className="mx-auto flex min-h-full max-w-lg flex-col bg-lilac-soft">
        <header className="bg-primary px-2 py-3 text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void navigate(safeEntry, { replace: true })}
              className="rounded-full p-2 hover:bg-white/10"
              aria-label="Back"
            >
              <ChevronLeft className="size-6" />
            </button>
            <h1 className="flex-1 pr-10 text-center text-xl font-bold">Schedule</h1>
          </div>
        </header>
        <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
          <p className="text-sm text-muted">No meals selected. Pick meals first.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              to="/meal"
              replace
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Go to Meal
            </Link>
            <Link
              to="/ingredients"
              replace
              className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
            >
              Go to Ingredients
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col bg-lilac-soft">
      <header className="sticky top-0 z-30 bg-primary text-white">
        <div className="flex items-center gap-2 px-2 py-3">
          <button
            type="button"
            onClick={() => void navigate(-1)}
            className="rounded-full p-2 hover:bg-white/10"
            aria-label="Back"
          >
            <ChevronLeft className="size-6" />
          </button>
          <h1 className="flex-1 pr-10 text-center text-xl font-bold">Schedule</h1>
        </div>
      </header>

      <div className="flex-1 space-y-4 px-4 py-4 pb-28">
        <p className="text-sm text-muted">
          Choose a date, day slot, and serve time for each meal.
        </p>

        {selectedMeals.map((meal) => {
          const draft = drafts.find((d) => d.mealId === meal.id)
          if (!draft) return null
          return (
            <article key={meal.id} className="rounded-2xl bg-surface p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-3">
                <ScheduleMealThumb meal={meal} />
                <h2 className="font-bold text-ink">{meal.name}</h2>
              </div>

              <div className="grid gap-3">
                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-ink">Date</span>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => updateDraft(meal.id, { date: e.target.value })}
                    className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 outline-none focus:border-primary"
                  />
                </label>

                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-ink">Slot</span>
                  <select
                    value={draft.slotId}
                    onChange={(e) => updateDraft(meal.id, { slotId: e.target.value })}
                    className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 outline-none focus:border-primary"
                  >
                    {orderedSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.name} ({slot.defaultTime})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-sm">
                  <span className="font-medium text-ink">Serve time</span>
                  <input
                    type="time"
                    value={draft.serveTime}
                    onChange={(e) => updateDraft(meal.id, { serveTime: e.target.value })}
                    className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 outline-none focus:border-primary"
                  />
                </label>
              </div>
            </article>
          )
        })}

        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>

      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full max-w-lg bg-primary px-4 py-4 text-center text-base font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving…' : `Confirm (${drafts.length})`}
        </button>
      </div>
    </div>
  )
}
