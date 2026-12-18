import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Sheet } from '@/components'
import { db, type LogType } from '@/db'
import { ClockTimePicker } from './ClockTimePicker'
import { QUICK_LOGS, type QuickLogDef } from './logTypes'

function toDateValue(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

function toTimeValue(date: Date): string {
  return format(date, 'HH:mm')
}

function combineLocalDateTime(dateStr: string, timeStr: string): Date | null {
  if (!dateStr.trim() || !timeStr.trim()) return null
  const date = new Date(`${dateStr}T${timeStr}`)
  if (Number.isNaN(date.getTime())) return null
  return date
}

interface QuickLogSheetProps {
  type: LogType | null
  onClose: () => void
  onViewHistory?: (type: LogType) => void
}

export function QuickLogSheet({ type, onClose, onViewHistory }: QuickLogSheetProps) {
  const def: QuickLogDef | undefined = QUICK_LOGS.find((item) => item.type === type)
  const [value, setValue] = useState('')
  const [date, setDate] = useState(() => toDateValue(new Date()))
  const [time, setTime] = useState(() => toTimeValue(new Date()))
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!type) return
    const now = new Date()
    setValue('')
    setDate(toDateValue(now))
    setTime(toTimeValue(now))
    setDescription('')
    setError(null)
  }, [type])

  if (!type || !def) return null

  const handleSave = async () => {
    const parsedValue =
      def.valueUnit && value.trim() !== '' ? Number(value) : undefined
    if (def.valueUnit && (parsedValue === undefined || Number.isNaN(parsedValue))) {
      setError(`Please enter a valid ${def.valueLabel ?? 'value'}`)
      return
    }

    const atDate = combineLocalDateTime(date, time)
    if (!atDate) {
      setError('Please enter a valid date and time.')
      return
    }

    if (def.needsDescription && !description.trim()) {
      setError('Description is required.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await db.logs.put({
        id: crypto.randomUUID(),
        type,
        value: parsedValue,
        unit: def.valueUnit,
        at: atDate.toISOString(),
        description: description.trim(),
      })
      onClose()
    } catch {
      setError('Could not save log.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={Boolean(type)} title={`Log ${def.label}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {def.valueUnit ? (
          <label className="block text-sm font-medium text-ink">
            {def.valueLabel ?? 'Value'} ({def.valueUnit})
            <input
              type="number"
              step="any"
              inputMode="decimal"
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                setError(null)
              }}
              className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-ink outline-none focus:border-primary"
              placeholder={`e.g. ${def.type === 'weight' ? '10.2' : '82'}`}
            />
          </label>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">Time</span>
          <ClockTimePicker
            key={type}
            value={time}
            onChange={(nextTime) => {
              setTime(nextTime)
              setError(null)
            }}
          />
        </div>

        <label className="block text-sm font-medium text-ink">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              setError(null)
            }}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-2.5 text-ink outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Description{def.needsDescription ? '' : ' (optional)'}
          <textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              setError(null)
            }}
            rows={3}
            className="mt-1.5 w-full resize-none rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-ink outline-none focus:border-primary"
            placeholder={
              def.type === 'illness'
                ? 'Symptoms, notes…'
                : def.type === 'custom'
                  ? 'What happened?'
                  : 'Optional note'
            }
          />
        </label>

        {error ? <p className="text-sm text-danger">{error}</p> : null}

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save log'}
        </button>

        {onViewHistory ? (
          <button
            type="button"
            onClick={() => onViewHistory(type)}
            className="rounded-2xl bg-lilac px-4 py-2.5 text-sm font-semibold text-primary hover:bg-border/60"
          >
            View {def.label.toLowerCase()} history
          </button>
        ) : null}
      </div>
    </Sheet>
  )
}
