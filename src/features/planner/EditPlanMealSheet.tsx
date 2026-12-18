import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import { Sheet } from '@/components'
import {
  db,
  type AmountUnit,
  type MealStatus,
  type PlanEntry,
  type Slot,
} from '@/db'
import { PLANNER_STATUSES, StatusSelect } from './StatusSelect'

interface EditPlanMealSheetProps {
  open: boolean
  entry: PlanEntry
  slots: Slot[]
  onClose: () => void
}

function extractLocalTime(serveAt: string, fallback: string): string {
  const parsed = new Date(serveAt)
  if (!Number.isNaN(parsed.getTime())) {
    return format(parsed, 'HH:mm')
  }
  const match = serveAt.match(/T(\d{2}:\d{2})/)
  return match ? match[1] : fallback
}

export function EditPlanMealSheet({
  open,
  entry,
  slots,
  onClose,
}: EditPlanMealSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Edit planned meal">
      {open ? (
        <EditPlanMealFields
          key={entry.id}
          entry={entry}
          slots={slots}
          onClose={onClose}
        />
      ) : null}
    </Sheet>
  )
}

function EditPlanMealFields({
  entry,
  slots,
  onClose,
}: {
  entry: PlanEntry
  slots: Slot[]
  onClose: () => void
}) {
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []

  const currentSlot = slots.find((s) => s.id === entry.slotId)
  const fallbackTime = currentSlot?.defaultTime ?? '08:00'

  const [mealId, setMealId] = useState(entry.mealId)
  const [date, setDate] = useState(entry.date)
  const [slotId, setSlotId] = useState(entry.slotId)
  const [time, setTime] = useState(() => extractLocalTime(entry.serveAt, fallbackTime))
  const [timeTouched, setTimeTouched] = useState(false)
  const [status, setStatus] = useState<MealStatus>(entry.status)
  const [amount, setAmount] = useState(
    entry.amount !== undefined ? String(entry.amount) : '',
  )
  const [unit, setUnit] = useState<AmountUnit>(entry.unit ?? 'g')
  const [remark, setRemark] = useState(entry.remark ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const mealOptions = useMemo(() => {
    const eligible = meals.filter((m) => !m.paused || m.id === entry.mealId)
    return eligible.sort((a, b) => a.name.localeCompare(b.name))
  }, [meals, entry.mealId])

  const mealExistsInOptions = mealOptions.some((m) => m.id === mealId)

  const statusOptions = useMemo<MealStatus[]>(() => {
    if (PLANNER_STATUSES.includes(entry.status)) return PLANNER_STATUSES
    return [...PLANNER_STATUSES, entry.status]
  }, [entry.status])

  const handleSlotChange = (nextSlotId: string) => {
    setSlotId(nextSlotId)
    if (!timeTouched) {
      const nextSlot = slots.find((s) => s.id === nextSlotId)
      if (nextSlot?.defaultTime) {
        setTime(nextSlot.defaultTime)
      }
    }
  }

  const handleSave = async () => {
    if (!mealId) {
      setError('Please select a meal.')
      return
    }
    if (!date) {
      setError('Please select a date.')
      return
    }
    if (!slotId) {
      setError('Please select a meal time slot.')
      return
    }
    if (!time) {
      setError('Please enter a serve time.')
      return
    }

    let parsedAmount: number | undefined
    if (amount.trim() !== '') {
      const num = Number(amount)
      if (!Number.isFinite(num) || num < 0) {
        setError('Amount must be a valid non-negative number.')
        return
      }
      parsedAmount = num
    }

    setSaving(true)
    setError(null)
    try {
      await db.planEntries.update(entry.id, {
        mealId,
        date,
        slotId,
        serveAt: `${date}T${time}:00`,
        status,
        amount: parsedAmount,
        unit: parsedAmount !== undefined ? unit : undefined,
        remark: remark.trim(),
      })
      onClose()
    } catch {
      setError('Could not save changes.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Menu / Meal</span>
        <select
          value={mealId}
          onChange={(event) => setMealId(event.target.value)}
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
        >
          {!mealExistsInOptions ? (
            <option value={mealId}>Unknown meal</option>
          ) : null}
          {mealOptions.map((meal) => (
            <option key={meal.id} value={meal.id}>
              {meal.name}
              {meal.paused ? ' (paused)' : ''}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Date</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Serve time</span>
          <input
            type="time"
            value={time}
            onChange={(event) => {
              setTime(event.target.value)
              setTimeTouched(true)
            }}
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Meal time slot</span>
        <select
          value={slotId}
          onChange={(event) => handleSlotChange(event.target.value)}
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
        >
          {slots.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {slot.name} ({slot.defaultTime})
            </option>
          ))}
        </select>
      </label>

      <div>
        <span className="mb-1.5 block text-xs font-medium text-muted">Status</span>
        <StatusSelect value={status} onChange={setStatus} options={statusOptions} />
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">
            Amount (optional)
          </span>
          <input
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="e.g. 120"
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Unit</span>
          <select
            value={unit}
            onChange={(event) => setUnit(event.target.value as AmountUnit)}
            className="h-[42px] rounded-xl border border-border bg-lilac-soft px-3 text-sm text-ink outline-none focus:border-primary"
          >
            <option value="g">g</option>
            <option value="ml">ml</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Note / Remark</span>
        <textarea
          rows={2}
          value={remark}
          onChange={(event) => setRemark(event.target.value)}
          placeholder="Optional note..."
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm text-ink outline-none focus:border-primary"
        />
      </label>

      {error ? <p className="text-xs font-medium text-danger">{error}</p> : null}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rounded-full px-4 py-2 text-sm font-semibold text-muted hover:bg-lilac-soft"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
