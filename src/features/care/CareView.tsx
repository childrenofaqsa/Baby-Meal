import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  HeartHandshake,
  Pencil,
  Plus,
} from 'lucide-react'
import { AppTabHeader } from '@/components'
import { db, type CareHabit, type Supplement } from '@/db'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { useMediaUrl } from '@/lib/useMediaUrl'
import { careIcon } from './careIcons'
import { CareItemForm, type CareKind } from './CareItemForm'
import { isCareDone, toggleCareDone } from './careLogs'
import { formatRecurrenceLabel, isDueOn } from './careRecurrence'

type Item = Supplement | CareHabit

type ColumnId = 'today' | 'supplements' | 'habits'

function itemTime(kind: CareKind, item: Item): string {
  if (kind === 'supplement') return (item as Supplement).time || '08:00'
  return (item as CareHabit).time || '08:00'
}

function byTime(kind: CareKind, a: Item, b: Item) {
  return itemTime(kind, a).localeCompare(itemTime(kind, b)) || a.name.localeCompare(b.name)
}

export function CareView() {
  const settings = useAppSettings()
  const [query, setQuery] = useState('')
  const [reorder, setReorder] = useState(false)
  const [form, setForm] = useState<{ kind: CareKind; item: Item | null } | null>(null)
  const [activeColumn, setActiveColumn] = useState<ColumnId>('today')
  const today = format(new Date(), 'yyyy-MM-dd')

  const supplements = useLiveQuery(() => db.supplements.orderBy('sortOrder').toArray(), []) ?? []
  const habits = useLiveQuery(() => db.careHabits.orderBy('sortOrder').toArray(), []) ?? []
  const logs = useLiveQuery(() => db.careLogs.where('date').equals(today).toArray(), [today]) ?? []

  const customizeHandled = useRef(false)
  useEffect(() => {
    if (settings.customizeTab === 'care' && !customizeHandled.current) {
      customizeHandled.current = true
      setReorder(true)
      setActiveColumn((prev) => (prev === 'today' ? 'supplements' : prev))
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const showPaused = reorder || settings.showPausedItems
  const q = query.trim().toLowerCase()

  const visibleSupps = useMemo(() => {
    return supplements.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q)) return false
      if (s.paused && !showPaused) return false
      return true
    })
  }, [supplements, q, showPaused])

  const visibleHabits = useMemo(() => {
    return habits.filter((h) => !q || h.name.toLowerCase().includes(q))
  }, [habits, q])

  const todaySupps = useMemo(() => {
    const day = new Date(`${today}T12:00:00`)
    return visibleSupps
      .filter((s) => !s.paused && isDueOn(s, day))
      .sort((a, b) => byTime('supplement', a, b))
  }, [visibleSupps, today])

  const todayHabits = useMemo(() => {
    const day = new Date(`${today}T12:00:00`)
    return visibleHabits
      .filter((h) => isDueOn(h, day))
      .sort((a, b) => byTime('habit', a, b))
  }, [visibleHabits, today])

  const todayItems = useMemo(() => {
    const rows: { kind: CareKind; item: Item }[] = [
      ...todaySupps.map((item) => ({ kind: 'supplement' as const, item })),
      ...todayHabits.map((item) => ({ kind: 'habit' as const, item })),
    ]
    return rows.sort(
      (a, b) =>
        itemTime(a.kind, a.item).localeCompare(itemTime(b.kind, b.item)) ||
        a.item.name.localeCompare(b.item.name),
    )
  }, [todaySupps, todayHabits])

  const todayDoneCount = useMemo(
    () => todayItems.filter(({ kind, item }) => isCareDone(logs, kind, item.id)).length,
    [todayItems, logs],
  )

  const folderSupps = useMemo(() => {
    const list = [...visibleSupps]
    if (reorder) return list
    return list.sort((a, b) => byTime('supplement', a, b))
  }, [visibleSupps, reorder])

  const folderHabits = useMemo(() => {
    const list = [...visibleHabits]
    if (reorder) return list
    return list.sort((a, b) => byTime('habit', a, b))
  }, [visibleHabits, reorder])

  const toggle = (kind: CareKind, itemId: string) => {
    void toggleCareDone(kind, itemId, today, isCareDone(logs, kind, itemId))
  }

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

  const allTodayDone = todayItems.length > 0 && todayDoneCount === todayItems.length
  const columns: {
    id: ColumnId
    label: string
    badge: string
    badgeDone?: boolean
  }[] = [
    {
      id: 'today',
      label: 'Today',
      badge: todayItems.length > 0 ? `${todayDoneCount}/${todayItems.length}` : '0',
      badgeDone: allTodayDone,
    },
    {
      id: 'supplements',
      label: 'Supplements',
      badge: String(folderSupps.length),
    },
    {
      id: 'habits',
      label: 'Habits',
      badge: String(folderHabits.length),
    },
  ]

  return (
    <div className="pb-24">
      <AppTabHeader
        title="Care"
        icon={HeartHandshake}
        searchPlaceholder="Search care"
        searchQuery={query}
        onSearchChange={setQuery}
      />

      <div
        role="tablist"
        aria-label="Care columns"
        className="sticky top-0 z-10 grid grid-cols-3 border-b border-border bg-surface shadow-xs"
      >
        {columns.map((col) => {
          const active = activeColumn === col.id
          return (
            <button
              key={col.id}
              id={`care-tab-${col.id}`}
              role="tab"
              type="button"
              aria-selected={active}
              aria-controls={`care-panel-${col.id}`}
              onClick={() => setActiveColumn(col.id)}
              className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-3 text-sm transition-colors ${
                active
                  ? 'border-primary bg-lilac-soft/60 font-bold text-primary'
                  : 'border-transparent font-medium text-muted hover:text-ink'
              }`}
            >
              <span className="truncate">{col.label}</span>
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  col.badgeDone
                    ? 'bg-success/15 text-success'
                    : active
                      ? 'bg-primary/15 text-primary'
                      : 'bg-lilac-soft text-muted'
                }`}
              >
                {col.badge}
              </span>
            </button>
          )
        })}
      </div>

      <div
        id={`care-panel-${activeColumn}`}
        role="tabpanel"
        aria-labelledby={`care-tab-${activeColumn}`}
        className="space-y-3 px-4 pt-4"
      >
        {reorder ? (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-lilac px-3.5 py-2.5">
            <p className="text-xs font-medium text-ink">
              {activeColumn === 'today'
                ? 'Switch to Supplements or Habits to reorder items.'
                : 'Use arrows to reorder items.'}
            </p>
            <button
              type="button"
              onClick={() => setReorder(false)}
              className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white"
            >
              Done
            </button>
          </div>
        ) : null}

        {activeColumn === 'today' ? (
          todayItems.length === 0 ? (
            <div className="rounded-2xl bg-surface p-6 text-center shadow-sm">
              <p className="text-sm text-muted">Nothing due today.</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {todayItems.map(({ kind, item }) => (
                <CareRow
                  key={`${kind}:${item.id}`}
                  kind={kind}
                  item={item}
                  done={isCareDone(logs, kind, item.id)}
                  reorder={false}
                  canUp={false}
                  canDown={false}
                  onToggle={() => toggle(kind, item.id)}
                  onEdit={() => setForm({ kind, item })}
                  onMove={() => undefined}
                />
              ))}
            </ul>
          )
        ) : null}

        {activeColumn === 'supplements' ? (
          <>
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setForm({ kind: 'supplement', item: null })}
                aria-label="Add supplement"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm"
              >
                <Plus className="size-4" />
                Add supplement
              </button>
            </div>
            {folderSupps.length === 0 ? (
              <div className="rounded-2xl bg-surface p-6 text-center shadow-sm">
                <p className="text-sm text-muted">No supplements.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {folderSupps.map((item, i) => (
                  <CareRow
                    key={item.id}
                    kind="supplement"
                    item={item}
                    done={isCareDone(logs, 'supplement', item.id)}
                    reorder={reorder}
                    canUp={i > 0}
                    canDown={i < folderSupps.length - 1}
                    onToggle={() => toggle('supplement', item.id)}
                    onEdit={() => setForm({ kind: 'supplement', item })}
                    onMove={(dir) => void move('supplement', folderSupps, i, dir)}
                  />
                ))}
              </ul>
            )}
          </>
        ) : null}

        {activeColumn === 'habits' ? (
          <>
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setForm({ kind: 'habit', item: null })}
                aria-label="Add habit"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm"
              >
                <Plus className="size-4" />
                Add habit
              </button>
            </div>
            {folderHabits.length === 0 ? (
              <div className="rounded-2xl bg-surface p-6 text-center shadow-sm">
                <p className="text-sm text-muted">No habits.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {folderHabits.map((item, i) => (
                  <CareRow
                    key={item.id}
                    kind="habit"
                    item={item}
                    done={isCareDone(logs, 'habit', item.id)}
                    reorder={reorder}
                    canUp={i > 0}
                    canDown={i < folderHabits.length - 1}
                    onToggle={() => toggle('habit', item.id)}
                    onEdit={() => setForm({ kind: 'habit', item })}
                    onMove={(dir) => void move('habit', folderHabits, i, dir)}
                  />
                ))}
              </ul>
            )}
          </>
        ) : null}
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
  onMove: (dir: -1 | 1) => void
}

function CareRow({
  kind,
  item,
  done,
  reorder,
  canUp,
  canDown,
  onToggle,
  onEdit,
  onMove,
}: CareRowProps) {
  const Icon = careIcon(item.icon)
  const url = useMediaUrl(undefined, item.imageBlob)
  const sup = kind === 'supplement' ? (item as Supplement) : null
  const paused = sup?.paused ?? false
  const time = itemTime(kind, item)
  const recurrenceLabel = formatRecurrenceLabel(item)
  const details = [
    paused ? 'Paused' : null,
    kind === 'supplement' ? (sup?.amount || null) : null,
    recurrenceLabel,
  ]
    .filter(Boolean)
    .join(' · ')

  const longPressTimer = useRef<number | null>(null)

  const clearLongPress = () => {
    if (longPressTimer.current != null) {
      window.clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  const startLongPress = () => {
    if (reorder) return
    clearLongPress()
    longPressTimer.current = window.setTimeout(() => {
      onEdit()
    }, 500)
  }

  return (
    <li
      className={`flex items-center gap-3 rounded-2xl bg-surface p-3.5 shadow-sm ${
        paused ? 'opacity-60' : ''
      }`}
    >
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-lilac text-primary">
        {url ? <img src={url} alt="" className="size-full object-cover" /> : <Icon className="size-5" />}
      </span>
      <div
        className="min-w-0 flex-1 select-none"
        onPointerDown={startLongPress}
        onPointerUp={clearLongPress}
        onPointerLeave={clearLongPress}
        onPointerCancel={clearLongPress}
        onContextMenu={(e) => {
          e.preventDefault()
          if (!reorder) onEdit()
        }}
      >
        <p
          className={`truncate text-lg font-semibold leading-snug text-ink ${
            done && !reorder ? 'line-through opacity-65' : ''
          }`}
        >
          {item.name}
        </p>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lilac-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">
            <Clock className="size-3" aria-hidden />
            {time}
          </span>
          {details ? <span className="truncate text-xs text-muted">{details}</span> : null}
        </div>
      </div>
      {reorder ? (
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${item.name}`}
            className="rounded-full p-2 text-muted hover:text-primary"
          >
            <Pencil className="size-4" />
          </button>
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
        <button
          type="button"
          onClick={onToggle}
          disabled={paused}
          aria-label={done ? 'Mark not done' : 'Mark done'}
          aria-pressed={done}
          className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 disabled:opacity-40 ${
            done ? 'border-success bg-success text-white' : 'border-border bg-surface text-transparent'
          }`}
        >
          <Check className="size-5" />
        </button>
      )}
    </li>
  )
}
