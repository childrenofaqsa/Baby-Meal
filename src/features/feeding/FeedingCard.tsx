import { useRef, useState } from 'react'
import { StickyNote } from 'lucide-react'
import { PhotoPicker, StatusChip } from '@/components'
import type { AmountUnit, FeedingEntry, Meal, MealStatus, PlanEntry } from '@/db'
import { db } from '@/db'
import { useNow } from '@/lib/useNow'
import {
  FEEDING_STATUSES,
  MealThumb,
  StatusSelect,
  getCountdown,
  useBlobUrl,
} from '@/features/planner'
import { serveFeedingEntry, unserveFeedingEntry } from './combineMeals'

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
  const [noteOpen, setNoteOpen] = useState(Boolean(entry.remark))
  const [platesOpen, setPlatesOpen] = useState(
    Boolean(entry.beforePhoto || entry.afterPhoto),
  )
  const beforeUrl = useBlobUrl(entry.beforePhoto)
  const afterUrl = useBlobUrl(entry.afterPhoto)
  const served = entry.status === 'fed' || Boolean(entry.servedAt)
  const longPressTimer = useRef<number | null>(null)
  const lastServeClickAt = useRef(0)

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

  const serveNow = async () => {
    lastServeClickAt.current = Date.now()
    await db.planEntries.update(entry.id, {
      servedAt: new Date().toISOString(),
      status: 'fed',
    })
  }

  const unserve = async () => {
    await db.planEntries
      .where('id')
      .equals(entry.id)
      .modify((row) => {
        row.status = 'cooked'
        delete row.servedAt
      })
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

  const setPhoto = async (field: 'beforePhoto' | 'afterPhoto', file: File) => {
    await db.planEntries.update(entry.id, { [field]: file })
  }

  const updateRemark = async (remark: string) => {
    if (remark === entry.remark) return
    await db.planEntries.update(entry.id, { remark })
  }

  return (
    <article
      className={[
        'rounded-2xl bg-surface p-3 shadow-sm',
        served ? 'ring-2 ring-success/40' : '',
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

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!served) void serveNow()
          }}
          onDoubleClick={(event) => {
            event.preventDefault()
            if (served && Date.now() - lastServeClickAt.current > 450) void unserve()
          }}
          className={[
            'rounded-full px-3 py-1.5 text-xs font-semibold',
            served
              ? 'border border-success bg-green-50 text-success'
              : 'bg-primary text-white hover:bg-primary-dark',
          ].join(' ')}
          title={served ? 'Double-tap to undo serve' : undefined}
        >
          {served ? 'Served' : 'Serve now'}
        </button>
        <button
          type="button"
          onClick={() => setPlatesOpen((v) => !v)}
          className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink"
        >
          Plates
        </button>
        <button
          type="button"
          onClick={() => setNoteOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink"
          aria-expanded={noteOpen}
        >
          <StickyNote className="size-3.5" />
          Note
        </button>
      </div>

      {noteOpen ? (
        <label className="mt-3 block">
          <span className="mb-1 block text-xs font-medium text-muted">Note</span>
          <textarea
            key={`${entry.id}-note-${entry.remark}`}
            defaultValue={entry.remark}
            rows={3}
            onBlur={(event) => void updateRemark(event.target.value.trim())}
            className="w-full resize-none rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm text-ink outline-none focus:border-primary"
          />
        </label>
      ) : null}

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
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

      {platesOpen ? (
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
      ) : null}
    </article>
  )
}

function UnplannedCard({ entry }: { entry: FeedingEntry }) {
  const now = useNow()
  const countdown = getCountdown(entry.serveAt, now, {
    status: entry.status === 'served' ? 'fed' : undefined,
    servedAt: entry.servedAt,
  })
  const [noteOpen, setNoteOpen] = useState(Boolean(entry.note))
  const [platesOpen, setPlatesOpen] = useState(
    Boolean(entry.beforePhoto || entry.afterPhoto),
  )
  const beforeUrl = useBlobUrl(entry.beforePhoto)
  const afterUrl = useBlobUrl(entry.afterPhoto)
  const served = entry.status === 'served'
  const lastServeClickAt = useRef(0)

  const serveNow = async () => {
    lastServeClickAt.current = Date.now()
    await serveFeedingEntry(entry)
  }

  const unserve = async () => {
    await unserveFeedingEntry(entry)
  }

  return (
    <article
      className={[
        'rounded-2xl bg-surface p-3 shadow-sm',
        served ? 'ring-2 ring-success/40' : '',
      ].join(' ')}
    >
      <div className="min-w-0">
        <h3 className="font-semibold text-ink">{entry.name}</h3>
        <p className="text-xs text-muted">Serve {countdown.absolute}</p>
        {entry.type ? <p className="text-xs text-muted">{entry.type}</p> : null}
        <p
          className={`mt-1 text-sm font-semibold ${
            countdown.overdue ? 'text-danger' : 'text-primary'
          }`}
        >
          {countdown.label}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!served) void serveNow()
          }}
          onDoubleClick={(event) => {
            event.preventDefault()
            if (served && Date.now() - lastServeClickAt.current > 450) void unserve()
          }}
          className={[
            'rounded-full px-3 py-1.5 text-xs font-semibold',
            served
              ? 'border border-success bg-green-50 text-success'
              : 'bg-primary text-white',
          ].join(' ')}
          title={served ? 'Double-tap to undo serve' : undefined}
        >
          {served ? 'Served' : 'Serve now'}
        </button>
        <button
          type="button"
          onClick={() => setPlatesOpen((v) => !v)}
          className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink"
        >
          Plates
        </button>
        <button
          type="button"
          onClick={() => setNoteOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink"
        >
          <StickyNote className="size-3.5" />
          Note
        </button>
      </div>

      {noteOpen ? (
        <textarea
          key={`${entry.id}-note`}
          defaultValue={entry.note}
          rows={3}
          onBlur={(event) =>
            void db.feedingEntries.update(entry.id, { note: event.target.value.trim() })
          }
          className="mt-3 w-full resize-none rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm outline-none focus:border-primary"
        />
      ) : null}

      {platesOpen ? (
        <div className="mt-4 space-y-2">
          <PhotoPicker
            label="Before plate photo"
            previewUrl={beforeUrl}
            onPick={(file) => void db.feedingEntries.update(entry.id, { beforePhoto: file })}
          />
          <PhotoPicker
            label="After plate photo"
            previewUrl={afterUrl}
            onPick={(file) => void db.feedingEntries.update(entry.id, { afterPhoto: file })}
          />
        </div>
      ) : null}
    </article>
  )
}
