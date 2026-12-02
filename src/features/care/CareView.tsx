import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import {
  ArrowDown,
  ArrowUp,
  Check,
  HeartHandshake,
  Pause,
  Pencil,
  Plus,
} from 'lucide-react'
import { AppTabHeader } from '@/components'
import { db, type CareHabit, type CareLog, type Supplement } from '@/db'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { useMediaUrl } from '@/lib/useMediaUrl'
import { careIcon } from './careIcons'
import { CareItemForm, type CareKind } from './CareItemForm'
import { formatRecurrenceLabel, isDueOn } from './careRecurrence'

type Item = Supplement | CareHabit

function logId(kind: CareKind, itemId: string, date: string) {
  return `${kind}:${itemId}:${date}`
}

export function CareView() {
  const settings = useAppSettings()
  const [query, setQuery] = useState('')
  const [reorder, setReorder] = useState(false)
  const [form, setForm] = useState<{ kind: CareKind; item: Item | null } | null>(null)
  const now = new Date()
  const today = format(now, 'yyyy-MM-dd')

  const supplements = useLiveQuery(() => db.supplements.orderBy('sortOrder').toArray(), []) ?? []
  const habits = useLiveQuery(() => db.careHabits.orderBy('sortOrder').toArray(), []) ?? []
  const logs = useLiveQuery(() => db.careLogs.where('date').equals(today).toArray(), [today]) ?? []

  const customizeHandled = useRef(false)
  useEffect(() => {
    if (settings.customizeTab === 'care' && !customizeHandled.current) {
      customizeHandled.current = true
      setReorder(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const doneSet = new Set(logs.filter((l) => l.done).map((l) => `${l.kind}:${l.itemId}`))

  const toggle = async (kind: CareKind, itemId: string) => {
    const id = logId(kind, itemId, today)
    const done = !doneSet.has(`${kind}:${itemId}`)
    const log: CareLog = { id, kind, itemId, date: today, done, at: done ? new Date().toISOString() : undefined }
    await db.careLogs.put(log)
  }

  const q = query.trim().toLowerCase()
  const matches = (i: Item) => !q || i.name.toLowerCase().includes(q)

  const visibleSupps = supplements.filter((s) => {
    if (!matches(s)) return false
    if (reorder) return true
    if (s.paused && !settings.showPausedItems) return false
    return isDueOn(s, now)
  })
  const visibleHabits = habits.filter(
    (h) => matches(h) && (reorder || isDueOn(h, now)),
  )

  const move = async (kind: CareKind, list: Item[], index: number, dir: -1 | 1) => {
    const other = list[index + dir]
    const cur = list[index]
    if (!other || !cur) return
    const table = kind === 'supplement' ? db.supplements : db.careHabits
    await db.transaction('rw', table, async () => {
      await table.update(cur.id, { sortOrder: other.sortOrder })
      await table.update(other.id, { sortOrder: cur.sortOrder })
    })
  }

  const togglePause = (s: Supplement) => db.supplements.update(s.id, { paused: !s.paused })

  const renderSection = (kind: CareKind, title: string, list: Item[], emptyText: string) => {
    const full = kind === 'supplement' ? supplements : habits
    const doneCount = list.filter((i) => doneSet.has(`${kind}:${i.id}`)).length
    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">{title}</h2>
            {!reorder && list.length > 0 ? (
              <p className="text-xs text-muted">
                {doneCount}/{list.length} done today
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setForm({ kind, item: null })}
            aria-label={`Add ${kind}`}
            className="flex size-9 items-center justify-center rounded-full bg-primary text-white shadow-sm"
          >
            <Plus className="size-5" />
          </button>
        </div>
        {list.length === 0 ? (
          <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-muted shadow-sm">
            {emptyText}
          </p>
        ) : (
          <ul className="space-y-2">
            {list.map((item, i) => {
              const fullIndex = full.findIndex((x) => x.id === item.id)
              return (
                <CareRow
                  key={item.id}
                  kind={kind}
                  item={item}
                  done={doneSet.has(`${kind}:${item.id}`)}
                  reorder={reorder}
                  canUp={fullIndex > 0 && i > 0}
                  canDown={fullIndex < full.length - 1 && i < list.length - 1}
                  onToggle={() => void toggle(kind, item.id)}
                  onEdit={() => setForm({ kind, item })}
                  onPause={kind === 'supplement' ? () => void togglePause(item as Supplement) : undefined}
                  onMove={(dir) => void move(kind, list, i, dir)}
                />
              )
            })}
          </ul>
        )}
      </section>
    )
  }

  return (
    <div className="pb-24">
      <AppTabHeader
        title="Care"
        icon={HeartHandshake}
        searchPlaceholder="Search care"
        searchQuery={query}
        onSearchChange={setQuery}
      />
      <div className="space-y-6 px-4 pt-4">
        {reorder ? (
          <div className="flex items-center justify-between rounded-2xl bg-lilac px-4 py-3">
            <p className="text-sm text-ink">Reorder mode: use the arrows to move items.</p>
            <button
              type="button"
              onClick={() => setReorder(false)}
              className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white"
            >
              Done
            </button>
          </div>
        ) : null}
        {renderSection(
          'supplement',
          'Supplements',
          visibleSupps,
          q ? 'No matching supplements.' : 'No supplements today. Tap + to add one.',
        )}
        {renderSection(
          'habit',
          'Habits',
          visibleHabits,
          q ? 'No matching habits.' : 'No habits yet. Tap + to add one.',
        )}
      </div>
      <CareItemForm
        open={form != null}
        kind={form?.kind ?? 'supplement'}
        item={form?.item ?? null}
        onClose={() => setForm(null)}
      />
    </div>
  )
}

interface CareRowProps {
  kind: CareKind
  item: Item
  done: boolean
  reorder: boolean
  canUp: boolean
  canDown: boolean
  onToggle: () => void
  onEdit: () => void
  onPause?: () => void
  onMove: (dir: -1 | 1) => void
}

function CareRow({ kind, item, done, reorder, canUp, canDown, onToggle, onEdit, onPause, onMove }: CareRowProps) {
  const Icon = careIcon(item.icon)
  const url = useMediaUrl(undefined, item.imageBlob)
  const sup = kind === 'supplement' ? (item as Supplement) : null
  const paused = sup?.paused ?? false
  const recurrenceLabel = formatRecurrenceLabel(item)
  const subtitle = sup
    ? [sup.time, sup.amount, recurrenceLabel].filter(Boolean).join(' · ')
    : recurrenceLabel

  return (
    <li
      className={`flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-sm ${
        paused ? 'opacity-60' : ''
      }`}
    >
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-lilac text-primary">
        {url ? <img src={url} alt="" className="size-full object-cover" /> : <Icon className="size-6" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold text-ink ${done && !reorder ? 'line-through opacity-70' : ''}`}>
          {item.name}
        </p>
        <p className="truncate text-xs text-muted">
          {paused ? 'Paused · ' : ''}
          {subtitle}
        </p>
      </div>
      {reorder ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUp}
            onClick={() => onMove(-1)}
            aria-label="Move up"
            className="rounded-full p-2 text-primary disabled:opacity-30"
          >
            <ArrowUp className="size-4" />
          </button>
          <button
            type="button"
            disabled={!canDown}
            onClick={() => onMove(1)}
            aria-label="Move down"
            className="rounded-full p-2 text-primary disabled:opacity-30"
          >
            <ArrowDown className="size-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          {onPause ? (
            <button
              type="button"
              onClick={onPause}
              aria-label={paused ? 'Resume' : 'Pause'}
              className={`rounded-full p-2 ${paused ? 'bg-lilac text-primary' : 'text-muted'}`}
            >
              <Pause className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${item.name}`}
            className="rounded-full p-2 text-muted"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={onToggle}
            disabled={paused}
            aria-label={done ? 'Mark not done' : 'Mark done'}
            aria-pressed={done}
            className={`flex size-9 items-center justify-center rounded-full border-2 disabled:opacity-40 ${
              done ? 'border-success bg-success text-white' : 'border-border text-transparent'
            }`}
          >
            <Check className="size-5" />
          </button>
        </div>
      )}
    </li>
  )
}
