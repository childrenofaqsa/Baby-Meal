import { format, parseISO } from 'date-fns'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { LogEntry } from '@/db'

interface GrowthChartsProps {
  logs: LogEntry[]
  show?: 'weight' | 'height' | 'both'
}

function chartData(logs: LogEntry[], type: 'weight' | 'height') {
  return logs
    .filter((log) => log.type === type && typeof log.value === 'number')
    .slice()
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((log) => ({
      at: log.at,
      label: format(parseISO(log.at), 'MMM d'),
      value: log.value as number,
    }))
}

function GrowthLine({
  title,
  unit,
  data,
  color,
}: {
  title: string
  unit: string
  data: { label: string; value: number }[]
  color: string
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-3xl bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        <p className="mt-3 text-sm text-muted">
          No {unit} entries yet. Log weight or height from Growth on the Tracker tab.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-3xl bg-surface p-4 shadow-sm">
      <h3 className="text-sm font-bold text-ink">
        {title} ({unit})
      </h3>
      <div className="mt-2 h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9d5ff" />
            <XAxis dataKey="label" tick={{ fill: '#7c6b92', fontSize: 11 }} />
            <YAxis
              domain={['auto', 'auto']}
              width={36}
              tick={{ fill: '#7c6b92', fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                borderColor: '#e9d5ff',
                fontSize: 12,
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2.5}
              dot={{ r: 4, fill: color, strokeWidth: 0 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function GrowthCharts({ logs, show = 'both' }: GrowthChartsProps) {
  const weight = chartData(logs, 'weight')
  const height = chartData(logs, 'height')

  return (
    <div className="flex flex-col gap-4">
      {show === 'weight' || show === 'both' ? (
        <GrowthLine title="Weight" unit="kg" data={weight} color="#8a2be2" />
      ) : null}
      {show === 'height' || show === 'both' ? (
        <GrowthLine title="Height" unit="cm" data={height} color="#a855f7" />
      ) : null}
    </div>
  )
}
