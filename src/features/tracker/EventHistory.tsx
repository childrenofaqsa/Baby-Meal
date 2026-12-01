import { format, parseISO } from 'date-fns'
import type { LogEntry, LogType } from '@/db'
import { LOG_TYPE_LABELS } from './logTypes'

interface EventHistoryProps {
  logs: LogEntry[]
  filter: LogType | 'all'
  onFilterChange: (filter: LogType | 'all') => void
}

export function EventHistory({ logs, filter, onFilterChange }: EventHistoryProps) {
  const filtered =
    filter === 'all' ? logs : logs.filter((log) => log.type === filter)

  const types: Array<LogType | 'all'> = [
    'all',
    'wake',
    'sleep',
    'pee',
    'potty',
    'height',
    'weight',
    'illness',
    'custom',
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {types.map((type) => {
          const active = filter === type
          const label = type === 'all' ? 'All' : LOG_TYPE_LABELS[type]
          return (
            <button
              key={type}
              type="button"
              onClick={() => onFilterChange(type)}
              className={[
                'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                active
                  ? 'bg-primary text-white'
                  : 'bg-surface text-muted shadow-sm hover:text-ink',
              ].join(' ')}
            >
              {label}
            </button>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-muted shadow-sm">
          No matching events yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {filtered.map((log) => (
            <li
              key={log.id}
              className="rounded-2xl bg-surface px-4 py-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {LOG_TYPE_LABELS[log.type]}
                  {log.value != null
                    ? ` · ${log.value}${log.unit ? ` ${log.unit}` : ''}`
                    : ''}
                </p>
                <p className="shrink-0 text-xs text-muted">
                  {format(parseISO(log.at), 'MMM d • h:mm a')}
                </p>
              </div>
              {log.description ? (
                <p className="mt-1 text-sm text-muted">{log.description}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
