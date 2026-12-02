import { useState } from 'react'
import { StickyNote, Trash2 } from 'lucide-react'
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
  const countdown = getCountdown(entry.serveAt, now, {
    status: entry.status,
    servedAt: entry.servedAt,
  })
  const [editingStatus, setEditingStatus] = useState(false)

  const updateStatus = async (status: MealStatus) => {
    await db.planEntries.update(entry.id, { status })
    setEditingStatus(false)
  }

  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')

  const openNote = () => {
    if (editingNote) {
      setEditingNote(false)
      return
    }
    setNoteDraft(entry.remark ?? '')
    setEditingNote(true)
  }

  const saveNote = async () => {
    const remark = noteDraft.trim()
    if (remark !== entry.remark) await db.planEntries.update(entry.id, { remark })
    setEditingNote(false)
  }

  const removeEntry = async () => {
    if (
      !window.confirm(
        'Remove this meal from the plan? This deletes the entry (use Discard status to keep waste tracking).',
      )
    ) {
      return
    }
    await db.planEntries.delete(entry.id)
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
            <div className="flex shrink-0 items-start gap-1">
              <button
                type="button"
                onClick={() => setEditingStatus((open) => !open)}
                aria-expanded={editingStatus}
                aria-label="Change status"
              >
                <StatusChip status={entry.status} />
              </button>
              <button
                type="button"
                onClick={openNote}
                aria-expanded={editingNote}
                aria-label={entry.remark ? 'Edit note' : 'Add note'}
                title={entry.remark || 'Add note'}
                className={`rounded-lg p-1.5 hover:bg-lilac-soft ${
                  entry.remark ? 'text-primary' : 'text-muted'
                }`}
              >
                <StickyNote
                  className="size-4"
                  fill={entry.remark ? 'currentColor' : 'none'}
                  fillOpacity={0.2}
                />
              </button>
              <button
                type="button"
                onClick={() => void removeEntry()}
                aria-label={`Remove ${meal?.name ?? 'meal'} from plan`}
                className="rounded-lg p-1.5 text-danger hover:bg-rose-50"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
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
          <p className="mb-2 text-xs font-medium text-muted">
            Status (Discard keeps the entry for waste tracking)
          </p>
          <StatusSelect value={entry.status} onChange={updateStatus} />
        </div>
      ) : null}

      {editingNote ? (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <textarea
            autoFocus
            rows={2}
            value={noteDraft}
            onChange={(event) => setNoteDraft(event.target.value)}
            placeholder="Add a note…"
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm text-ink outline-none focus:border-primary"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingNote(false)}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void saveNote()}
              className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white"
            >
              Save
            </button>
          </div>
        </div>
      ) : null}
    </article>
  )
}
