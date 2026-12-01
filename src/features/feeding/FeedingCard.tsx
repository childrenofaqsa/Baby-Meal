import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { PhotoPicker, StatusChip } from '@/components'
import type { AmountUnit, Meal, MealStatus, PlanEntry } from '@/db'
import { db } from '@/db'
import { MealThumb, StatusSelect, useBlobUrl } from '@/features/planner'

const FEEDING_STATUSES: MealStatus[] = ['cooked', 'feeding', 'fed', 'discarded']

interface FeedingCardProps {
  entry: PlanEntry
  meal?: Meal
}

export function FeedingCard({ entry, meal }: FeedingCardProps) {
  const [editingStatus, setEditingStatus] = useState(false)
  const beforeUrl = useBlobUrl(entry.beforePhoto)
  const afterUrl = useBlobUrl(entry.afterPhoto)

  const serveAtLabel = safeFormat(entry.serveAt, 'MMM d • h:mm a')
  const servedLabel = entry.servedAt ? safeFormat(entry.servedAt, 'h:mm a') : null

  const serveNow = async () => {
    const patch: Partial<PlanEntry> = {
      servedAt: new Date().toISOString(),
    }
    if (entry.status === 'cooked') {
      patch.status = 'feeding'
    }
    await db.planEntries.update(entry.id, patch)
  }

  const updateStatus = async (status: MealStatus) => {
    await db.planEntries.update(entry.id, { status })
    setEditingStatus(false)
  }

  const updateAmount = async (amount: number | undefined, unit: AmountUnit) => {
    await db.planEntries.update(entry.id, { amount, unit })
  }

  const setPhoto = async (field: 'beforePhoto' | 'afterPhoto', file: File) => {
    await db.planEntries.update(entry.id, { [field]: file })
  }

  return (
    <article className="rounded-2xl bg-surface p-4 shadow-sm">
      <div className="flex gap-3">
        <MealThumb
          name={meal?.name ?? 'Meal'}
          imageUrl={meal?.imageUrl}
          imageBlob={meal?.imageBlob}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-muted">{serveAtLabel}</p>
              <h3 className="truncate font-semibold text-ink">
                {meal?.name ?? 'Unknown meal'}
              </h3>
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
          {servedLabel ? (
            <p className="mt-1 text-xs font-medium text-primary">Served {servedLabel}</p>
          ) : null}
        </div>
      </div>

      {editingStatus ? (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-2 text-xs font-medium text-muted">Status</p>
          <StatusSelect
            value={entry.status}
            onChange={updateStatus}
            options={FEEDING_STATUSES}
          />
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void serveNow()}
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Serve now
        </button>
        {entry.servedAt ? (
          <span className="text-xs text-muted">Updates actual serve time</span>
        ) : (
          <span className="text-xs text-muted">Records served time</span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Ate amount</span>
          <input
            key={`${entry.id}-amount-${entry.amount ?? ''}`}
            type="number"
            min={0}
            step="any"
            defaultValue={entry.amount ?? ''}
            placeholder="0"
            onBlur={(event) => {
              const raw = event.target.value.trim()
              const amount = raw === '' ? undefined : Number(raw)
              void updateAmount(
                amount !== undefined && Number.isFinite(amount) ? amount : undefined,
                entry.unit ?? 'g',
              )
            }}
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm text-ink outline-none focus:border-primary"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Unit</span>
          <select
            value={entry.unit ?? 'g'}
            onChange={(event) =>
              void updateAmount(entry.amount, event.target.value as AmountUnit)
            }
            className="h-[42px] rounded-xl border border-border bg-lilac-soft px-3 text-sm text-ink outline-none focus:border-primary"
          >
            <option value="g">g</option>
            <option value="ml">ml</option>
          </select>
        </label>
      </div>

      <div className="mt-4 space-y-2">
        <PhotoPicker
          label="Before plate photo"
          previewUrl={beforeUrl}
          onPick={(file) => void setPhoto('beforePhoto', file)}
        />
        <PhotoPicker
          label="After plate photo"
          previewUrl={afterUrl}
          onPick={(file) => void setPhoto('afterPhoto', file)}
        />
      </div>
    </article>
  )
}

function safeFormat(value: string, pattern: string): string {
  try {
    return format(parseISO(value), pattern)
  } catch {
    return value
  }
}
