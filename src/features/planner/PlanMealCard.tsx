import { useState } from 'react'
import { StatusChip } from '@/components'
import type { Meal, MealStatus, PlanEntry } from '@/db'
import { db } from '@/db'
import { useNow } from '@/lib/useNow'
import { getCountdown } from './countdown'
import { MealThumb } from './MealThumb'
import { StatusSelect } from './StatusSelect'

interface PlanMealCardProps {
  entry: PlanEntry
  meal?: Meal
}

export function PlanMealCard({ entry, meal }: PlanMealCardProps) {
  const now = useNow()
  const countdown = getCountdown(entry.serveAt, now)
  const [editingStatus, setEditingStatus] = useState(false)

  const updateStatus = async (status: MealStatus) => {
    await db.planEntries.update(entry.id, { status })
    setEditingStatus(false)
  }

  const updateRemark = async (remark: string) => {
    if (remark === entry.remark) return
    await db.planEntries.update(entry.id, { remark })
  }

  return (
    <article className="rounded-2xl bg-surface p-3 shadow-sm">
      <div className="flex gap-3">
        <MealThumb
          name={meal?.name ?? 'Meal'}
          imageUrl={meal?.imageUrl}
          imageBlob={meal?.imageBlob}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-ink">
                {meal?.name ?? 'Unknown meal'}
              </h3>
              <p className="text-xs text-muted">Serve {countdown.absolute}</p>
            </div>
            <button
              type="button"
              onClick={() => setEditingStatus((open) => !open)}
              aria-expanded={editingStatus}
              aria-label="Change status"
            >
              <StatusChip status={entry.status} />
            </button>
          </div>
          <p
            className={`mt-1 text-sm font-semibold ${
              countdown.overdue ? 'text-danger' : 'text-primary'
            }`}
          >
            {countdown.label}
          </p>
        </div>
      </div>

      {editingStatus ? (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-2 text-xs font-medium text-muted">Status</p>
          <StatusSelect value={entry.status} onChange={updateStatus} />
        </div>
      ) : null}

      <label className="mt-3 block">
        <span className="mb-1 block text-xs font-medium text-muted">Remark</span>
        <input
          key={`${entry.id}-${entry.remark}`}
          type="text"
          defaultValue={entry.remark}
          placeholder="Add a note…"
          onBlur={(event) => void updateRemark(event.target.value.trim())}
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm text-ink outline-none focus:border-primary"
        />
      </label>
    </article>
  )
}
