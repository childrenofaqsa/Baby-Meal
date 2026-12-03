import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  addDays,
  format,
  isSameDay,
  parseISO,
  startOfDay,
} from 'date-fns'
import {
  ChevronLeft,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '@/components'
import { db, type LogEntry, type LogType } from '@/db'
import { GrowthCharts } from './GrowthCharts'
import { LOG_TYPE_LABELS, showsEatingHistory } from './logTypes'
import { QuickLogSheet } from './QuickLogSheet'

interface LogTypeViewProps {
  type: LogType
  onBack: () => void
}

function fmtTime(iso: string): string {
  try {
    return format(parseISO(iso), 'HH:mm')
  } catch {
    return ''
  }
}

function fmtDate(iso: string): string {
  try {
    return format(parseISO(iso), 'EEE, MMM d')
  } catch {
    return iso
  }
}

function entrySummary(log: LogEntry): string {
  const parts: string[] = []
  if (log.value != null) {
    parts.push(`${log.value}${log.unit ? ` ${log.unit}` : ''}`)
  }
  if (log.description.trim()) parts.push(log.description.trim())
  return parts.join(' · ')
}

export function LogTypeView({ type, onBack }: LogTypeViewProps) {
  const [logging, setLogging] = useState(false)

  const logs =
    useLiveQuery(async () => {
      const rows = await db.logs.where('type').equals(type).toArray()
      return rows.sort((a, b) => b.at.localeCompare(a.at))
    }, [type]) ?? []

  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? []
  const mealName = useMemo(() => new Map(meals.map((m) => [m.id, m.name])), [meals])

  const plans =
    useLiveQuery(() => {
      if (!showsEatingHistory(type)) return []
      const oldest = format(addDays(startOfDay(new Date()), -13), 'yyyy-MM-dd')
      return db.planEntries.where('date').aboveOrEqual(oldest).toArray()
    }, [type]) ?? []
  const feedings =
    useLiveQuery(() => {
      if (!showsEatingHistory(type)) return []
      const oldest = format(addDays(startOfDay(new Date()), -13), 'yyyy-MM-dd')
      return db.feedingEntries.where('date').aboveOrEqual(oldest).toArray()
    }, [type]) ?? []

  const eating = useMemo(() => {
    if (!showsEatingHistory(type)) return []
    const rows = [
      ...plans
        .filter(
          (p) =>
            (p.status === 'fed' || p.status === 'feeding') && !p.combinedFeedingId,
        )
        .map((p) => ({
          id: p.id,
          name: mealName.get(p.mealId) ?? 'Meal',
          at: p.servedAt ?? p.serveAt,
          amount: p.amount,
          unit: p.unit,
          date: p.date,
        })),
      ...feedings
        .filter((f) => f.status === 'served')
        .map((f) => ({
          id: f.id,
          name: f.name,
          at: f.servedAt ?? f.serveAt,
          amount: f.amount,
          unit: f.unit,
          date: f.date,
        })),
    ]
    return rows.sort((a, b) => b.at.localeCompare(a.at))
  }, [type, plans, feedings, mealName])

  const frequency = useMemo(() => {
    const today = startOfDay(new Date())
    return Array.from({ length: 14 }, (_, i) => {
      const day = addDays(today, -(13 - i))
      const count = logs.filter((l) => isSameDay(parseISO(l.at), day)).length
      return {
        label: format(day, 'M/d'),
        count,
      }
    })
  }, [logs])

  const remove = async (id: string) => {
    await db.logs.delete(id)
  }

  const isGrowth = type === 'height' || type === 'weight'

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title={LOG_TYPE_LABELS[type]}
        leading={
          <button
            type="button"
            onClick={onBack}
            className="rounded-full p-2 text-white/90 hover:bg-white/15"
            aria-label="Back"
          >
            <ChevronLeft className="size-6" />
          </button>
        }
        actions={
          <button
            type="button"
            onClick={() => setLogging(true)}
            className="rounded-full p-2 text-white/90 hover:bg-white/15"
            aria-label={`Add ${LOG_TYPE_LABELS[type]}`}
          >
            <Plus className="size-5" />
          </button>
        }
      />

      <div className="flex flex-col gap-4 px-4 py-4">
        {isGrowth ? (
          <GrowthCharts logs={logs} show={type} />
        ) : (
          <section className="rounded-3xl bg-surface p-4 shadow-sm">
            <h2 className="text-sm font-bold text-ink">Last 14 days</h2>
            <div className="mt-2 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={frequency} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e9d5ff" />
                  <XAxis dataKey="label" tick={{ fill: '#7c6b92', fontSize: 10 }} interval={2} />
                  <YAxis
                    allowDecimals={false}
                    width={28}
                    tick={{ fill: '#7c6b92', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: '#e9d5ff',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#8a2be2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {showsEatingHistory(type) ? (
          <section className="space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Utensils className="size-4 text-primary" />
              Eating history
            </h2>
            {eating.length === 0 ? (
              <p className="rounded-2xl bg-surface px-4 py-4 text-sm text-muted shadow-sm">
                No feedings yet
              </p>
            ) : (
              <ul className="space-y-2">
                {eating.slice(0, 20).map((row) => (
                  <li
                    key={row.id}
                    className="rounded-2xl bg-surface px-3 py-2.5 text-sm shadow-sm"
                  >
                    <p className="break-words font-semibold text-ink">{row.name}</p>
                    <p className="mt-0.5 break-words text-xs text-muted">
                      {format(parseISO(row.date), 'MMM d')}
                      {row.at ? ` · ${fmtTime(row.at)}` : ''}
                      {row.amount != null
                        ? ` · ${row.amount}${row.unit ?? ''}`
                        : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-ink">History</h2>
          {logs.length === 0 ? (
            <p className="rounded-2xl bg-surface px-4 py-4 text-sm text-muted shadow-sm">
              No entries yet
            </p>
          ) : (
            <ul className="space-y-2">
              {logs.map((log) => {
                const summary = entrySummary(log)
                return (
                  <li
                    key={log.id}
                    className="flex items-start gap-2 rounded-2xl bg-surface px-3 py-2.5 shadow-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-ink">
                        {fmtDate(log.at)}
                        <span className="ml-2 font-normal text-muted">{fmtTime(log.at)}</span>
                      </p>
                      {summary ? (
                        <p className="mt-0.5 break-words text-sm text-ink">{summary}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => void remove(log.id)}
                      className="shrink-0 rounded-full p-2 text-muted hover:bg-lilac hover:text-danger"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <QuickLogSheet type={logging ? type : null} onClose={() => setLogging(false)} />
    </div>
  )
}
