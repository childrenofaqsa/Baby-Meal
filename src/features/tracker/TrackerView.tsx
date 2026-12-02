import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  addDays,
  format,
  isSameDay,
  parseISO,
  startOfDay,
} from 'date-fns'
import {
  Check,
  ChartColumn,
  ChevronDown,
  Plus,
  SlidersHorizontal,
  Utensils,
  X,
} from 'lucide-react'
import { AppTabHeader } from '@/components'
import { TRACKER_DAY_COUNT_OPTIONS, db, type LogEntry, type TrackerDayCount } from '@/db'
import { clearCustomizeTab, setAppSettings, useAppSettings } from '@/lib/appSettings'
import { isDueOn } from '@/features/care/careRecurrence'
import { GrowthCharts } from './GrowthCharts'
import { LOG_TYPE_LABELS, QUICK_LOGS } from './logTypes'
import { QuickLogSheet } from './QuickLogSheet'
import type { LogType } from '@/db'

function fmtTime(iso?: string): string {
  if (!iso) return ''
  try {
    return format(parseISO(iso), 'HH:mm')
  } catch {
    return ''
  }
}

interface FeedRow {
  id: string
  name: string
  time: string
  amount?: number
  unit?: string
}

export function TrackerView() {
  const settings = useAppSettings()
  const dayCount = settings.trackerDayCount
  const [editMode, setEditMode] = useState(false)
  const [logType, setLogType] = useState<LogType | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [chartsOpen, setChartsOpen] = useState(false)

  useEffect(() => {
    if (settings.customizeTab === 'tracker') {
      setEditMode(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const setCount = (n: TrackerDayCount) => {
    void setAppSettings({ trackerDayCount: n })
  }

  const days = useMemo(() => {
    const today = startOfDay(new Date())
    return Array.from({ length: dayCount }, (_, i) => addDays(today, -i))
  }, [dayCount])
  const oldest = format(days[days.length - 1], 'yyyy-MM-dd')

  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const plans =
    useLiveQuery(
      () => db.planEntries.where('date').aboveOrEqual(oldest).toArray(),
      [oldest],
    ) ?? []
  const feedings =
    useLiveQuery(
      () => db.feedingEntries.where('date').aboveOrEqual(oldest).toArray(),
      [oldest],
    ) ?? []
  const supplements = useLiveQuery(() => db.supplements.toArray(), []) ?? []
  const habits = useLiveQuery(() => db.careHabits.toArray(), []) ?? []
  const careLogs =
    useLiveQuery(
      () => db.careLogs.where('date').aboveOrEqual(oldest).toArray(),
      [oldest],
    ) ?? []
  const logs =
    useLiveQuery(async () => {
      const all = await db.logs.toArray()
      return all.sort((a, b) => b.at.localeCompare(a.at))
    }, []) ?? []

  const mealName = useMemo(() => new Map(meals.map((m) => [m.id, m.name])), [meals])

  const sortedSupps = useMemo(
    () => supplements.filter((s) => !s.paused).sort((a, b) => a.sortOrder - b.sortOrder),
    [supplements],
  )
  const sortedHabits = useMemo(
    () => [...habits].sort((a, b) => a.sortOrder - b.sortOrder),
    [habits],
  )

  return (
    <div className="flex min-h-full flex-col">
      <AppTabHeader title="Tracker" icon={ChartColumn} />

      <div className="flex flex-col gap-4 py-4">
        {editMode ? (
          <div className="mx-4 rounded-2xl bg-lilac p-3">
            <p className="text-sm font-semibold text-ink">Customize Tracker</p>
            <p className="mt-0.5 text-xs text-muted">
              Choose how many days to show. Today is always first; swipe right for older days.
            </p>
            <div className="mt-2 flex items-center gap-2">
              {TRACKER_DAY_COUNT_OPTIONS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  className={[
                    'rounded-full px-3 py-1.5 text-sm font-semibold',
                    dayCount === n ? 'bg-primary text-white' : 'bg-surface text-ink',
                  ].join(' ')}
                >
                  {n} days
                </button>
              ))}
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="ml-auto rounded-full bg-surface px-3 py-1.5 text-sm font-semibold text-primary"
              >
                Done
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between px-4">
          <h2 className="text-base font-bold text-ink">Daily log</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              aria-label="Customize days"
              className="rounded-full bg-lilac p-2 text-primary"
            >
              <SlidersHorizontal className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="flex items-center gap-1 rounded-full bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm"
            >
              <Plus className="size-4" />
              Log
            </button>
          </div>
        </div>

        {pickerOpen ? (
          <div className="mx-4 grid grid-cols-4 gap-2">
            {QUICK_LOGS.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    setLogType(item.type)
                    setPickerOpen(false)
                  }}
                  className="flex flex-col items-center gap-1.5 rounded-2xl bg-surface px-1 py-3 text-center shadow-sm"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-lilac text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-[10px] font-semibold leading-tight text-ink">
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="flex gap-3 overflow-x-auto px-4 pb-2">
          {days.map((day, i) => {
            const date = format(day, 'yyyy-MM-dd')
            const isToday = i === 0

            const feedRows: FeedRow[] = [
              ...plans
                .filter(
                  (p) =>
                    p.date === date &&
                    (p.status === 'fed' || p.status === 'feeding') &&
                    !p.combinedFeedingId,
                )
                .map((p) => ({
                  id: p.id,
                  name: mealName.get(p.mealId) ?? 'Meal',
                  time: fmtTime(p.servedAt ?? p.serveAt),
                  amount: p.amount,
                  unit: p.unit,
                })),
              ...feedings
                .filter((f) => f.date === date && f.status === 'served')
                .map((f) => ({
                  id: f.id,
                  name: f.name,
                  time: fmtTime(f.servedAt ?? f.serveAt),
                  amount: f.amount,
                  unit: f.unit,
                })),
            ].sort((a, b) => a.time.localeCompare(b.time))

            const doneSet = new Set(
              careLogs
                .filter((c) => c.date === date && c.done)
                .map((c) => `${c.kind}:${c.itemId}`),
            )
            const suppsForDay = sortedSupps.filter((s) => isDueOn(s, day))
            const habitsForDay = sortedHabits.filter((h) => isDueOn(h, day))

            const measured = logs.filter(
              (l: LogEntry) =>
                (l.type === 'height' || l.type === 'weight' || l.type === 'illness') &&
                isSameDay(parseISO(l.at), day),
            )

            return (
              <section
                key={date}
                className={[
                  'flex w-60 shrink-0 flex-col gap-3 rounded-2xl p-3 shadow-sm',
                  isToday ? 'bg-lilac ring-2 ring-primary' : 'bg-surface',
                ].join(' ')}
              >
                <header>
                  <p className="text-sm font-bold text-ink">
                    {isToday ? 'Today' : i === 1 ? 'Yesterday' : format(day, 'EEEE')}
                  </p>
                  <p className="text-xs text-muted">{format(day, 'MMM d')}</p>
                </header>

                <div>
                  <h3 className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-muted">
                    <Utensils className="size-3" /> Feeding
                  </h3>
                  {feedRows.length === 0 ? (
                    <p className="text-xs text-muted">No feedings</p>
                  ) : (
                    <ul className="space-y-1">
                      {feedRows.map((r) => (
                        <li key={r.id} className="flex justify-between gap-2 text-sm text-ink">
                          <span className="truncate">{r.name}</span>
                          <span className="shrink-0 text-xs text-muted">
                            {r.amount ? `${r.amount}${r.unit ?? ''} · ` : ''}
                            {r.time}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {suppsForDay.length > 0 ? (
                  <div>
                    <h3 className="mb-1 text-xs font-bold uppercase text-muted">Supplements</h3>
                    <ul className="space-y-1">
                      {suppsForDay.map((s) => (
                        <DoneRow
                          key={s.id}
                          label={s.name}
                          done={doneSet.has(`supplement:${s.id}`)}
                        />
                      ))}
                    </ul>
                  </div>
                ) : null}

                {habitsForDay.length > 0 ? (
                  <div>
                    <h3 className="mb-1 text-xs font-bold uppercase text-muted">Habits</h3>
                    <ul className="space-y-1">
                      {habitsForDay.map((h) => (
                        <DoneRow
                          key={h.id}
                          label={h.name}
                          done={doneSet.has(`habit:${h.id}`)}
                        />
                      ))}
                    </ul>
                  </div>
                ) : null}

                {measured.length > 0 ? (
                  <div>
                    <h3 className="mb-1 text-xs font-bold uppercase text-muted">Measured</h3>
                    <ul className="space-y-1">
                      {measured.map((l) => (
                        <li key={l.id} className="text-sm text-ink">
                          <span className="font-semibold">{LOG_TYPE_LABELS[l.type]}</span>
                          {l.value != null ? `: ${l.value} ${l.unit ?? ''}` : ''}
                          {l.description ? ` – ${l.description}` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>

        <section className="px-4">
          <button
            type="button"
            onClick={() => setChartsOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl bg-surface px-4 py-3 text-sm font-bold text-ink shadow-sm"
          >
            Growth charts
            <ChevronDown
              className={['size-4 text-muted transition-transform', chartsOpen ? 'rotate-180' : ''].join(' ')}
            />
          </button>
          {chartsOpen ? (
            <div className="mt-3">
              <GrowthCharts logs={logs} show="both" />
            </div>
          ) : null}
        </section>
      </div>

      <QuickLogSheet type={logType} onClose={() => setLogType(null)} />
    </div>
  )
}

function DoneRow({ label, done }: { label: string; done: boolean }) {
  return (
    <li className="flex items-center gap-2 text-sm text-ink">
      <span
        className={[
          'flex size-5 shrink-0 items-center justify-center rounded-full',
          done ? 'bg-primary text-white' : 'bg-lilac text-muted',
        ].join(' ')}
      >
        {done ? <Check className="size-3" /> : <X className="size-3" />}
      </span>
      <span className={['truncate', done ? '' : 'text-muted'].join(' ')}>{label}</span>
    </li>
  )
}
