import { useRef, useState } from 'react'
import { StatusChip } from '@/components'
import type { AmountUnit, FeedingEntry, Meal, MealStatus, PlanEntry } from '@/db'
import { db } from '@/db'
import { useNow } from '@/lib/useNow'
import { FEEDING_STATUSES, MealThumb, StatusSelect, getCountdown } from '@/features/planner'

interface PlanModeProps {
  mode: 'plan'
  entry: PlanEntry
  meal?: Meal
  combineMode?: boolean
  combineSelected?: boolean
  onToggleCombine?: () => void
  onLongPressCombine?: () => void
}

interface FeedingModeProps {
  mode: 'feedingEntry'
  feedingEntry: FeedingEntry
}

type FeedingCardProps = PlanModeProps | FeedingModeProps

export function FeedingCard(props: FeedingCardProps) {
  if (props.mode === 'feedingEntry') {
    return <UnplannedCard entry={props.feedingEntry} />
  }
  return (
    <PlanFeedingCard
      entry={props.entry}
      meal={props.meal}
      combineMode={props.combineMode}
      combineSelected={props.combineSelected}
      onToggleCombine={props.onToggleCombine}
      onLongPressCombine={props.onLongPressCombine}
    />
  )
}

function PlanFeedingCard({
  entry,
  meal,
  combineMode,
  combineSelected,
  onToggleCombine,
  onLongPressCombine,
}: {
  entry: PlanEntry
  meal?: Meal
  combineMode?: boolean
  combineSelected?: boolean
  onToggleCombine?: () => void
  onLongPressCombine?: () => void
}) {
  const now = useNow()
  const countdown = getCountdown(entry.serveAt, now, {
    status: entry.status,
    servedAt: entry.servedAt,
  })
  const [editingStatus, setEditingStatus] = useState(false)
  const served = entry.status === 'fed' || Boolean(entry.servedAt)
  const discarded = entry.status === 'discarded'
  const longPressTimer = useRef<number | null>(null)

  const clearLongPress = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  const startLongPress = () => {
    clearLongPress()
    longPressTimer.current = window.setTimeout(() => {
      longPressTimer.current = null
      onLongPressCombine?.()
    }, 450)
  }

  const updateStatus = async (status: MealStatus) => {
    await db.planEntries
      .where('id')
      .equals(entry.id)
      .modify((row) => {
        row.status = status
        if (status === 'fed') {
          if (!row.servedAt) row.servedAt = new Date().toISOString()
        } else {
          delete row.servedAt
        }
      })
    setEditingStatus(false)
  }

  const updateAmount = async (amount: number | undefined, unit: AmountUnit) => {
    await db.planEntries.update(entry.id, { amount, unit })
  }

  return (
    <article
      className={[
        'rounded-2xl bg-surface p-3 shadow-sm',
        served ? 'ring-2 ring-success/40' : '',
        discarded ? 'opacity-65' : '',
        combineSelected ? 'ring-2 ring-primary' : '',
      ].join(' ')}
      onPointerDown={combineMode ? undefined : startLongPress}
      onPointerUp={clearLongPress}
      onPointerLeave={clearLongPress}
      onPointerCancel={clearLongPress}
      onContextMenu={(event) => {
        if (!onLongPressCombine) return
        event.preventDefault()
        onLongPressCombine()
      }}
    >
      <div className="flex gap-3">
        {combineMode ? (
          <button
            type="button"
            onClick={onToggleCombine}
            aria-pressed={combineSelected}
            className={[
              'mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2',
              combineSelected
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface',
            ].join(' ')}
          />
        ) : null}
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
          {entry.remark ? (
            <p className="mt-1 text-xs text-muted">{entry.remark}</p>
          ) : null}
        </div>
      </div>

      {editingStatus ? (
        <div className="mt-3 border-t border-border pt-3">
          <StatusSelect
            value={entry.status}
            onChange={updateStatus}
            options={FEEDING_STATUSES}
          />
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Ate amount</span>
          <input
            key={`${entry.id}-amount-${entry.amount ?? ''}`}
            type="number"
            min={0}
            step="any"
            defaultValue={entry.amount ?? ''}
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
    </article>
  )
}

function UnplannedCard({ entry }: { entry: FeedingEntry }) {
  const now = useNow()
  const countdown = getCountdown(entry.serveAt, now, {
    status: entry.status === 'served' ? 'fed' : entry.status === 'discarded' ? 'discarded' : undefined,
    servedAt: entry.servedAt,
  })
  const served = entry.status === 'served'
  const discarded = entry.status === 'discarded'

  const details = [
    entry.type,
    entry.amount !== undefined ? `${entry.amount} ${entry.unit ?? 'g'}` : null,
  ].filter(Boolean)

  return (
    <article
      className={[
        'rounded-2xl bg-surface p-3 shadow-sm',
        served ? 'ring-2 ring-success/40' : '',
        discarded ? 'opacity-65' : '',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{entry.name}</h3>
          <p className="text-xs text-muted">
            Serve {countdown.absolute}
            {details.length > 0 ? ` · ${details.join(' · ')}` : ''}
          </p>
          <p
            className={`mt-1 text-sm font-semibold ${
              countdown.overdue ? 'text-danger' : 'text-primary'
            }`}
          >
            {countdown.label}
          </p>
          {entry.note ? (
            <p className="mt-1 text-xs text-muted">{entry.note}</p>
          ) : null}
        </div>
        <StatusChip
          status={
            served ? 'fed' : discarded ? 'discarded' : 'cooked'
          }
        />
      </div>
    </article>
  )
}
