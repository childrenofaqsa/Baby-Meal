import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Sheet } from '@/components'
import { db, type LogType } from '@/db'
import { QUICK_LOGS, type QuickLogDef } from './logTypes'

function toLocalInputValue(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

interface QuickLogSheetProps {
  type: LogType | null
  onClose: () => void
}

export function QuickLogSheet({ type, onClose }: QuickLogSheetProps) {
  const def: QuickLogDef | undefined = QUICK_LOGS.find((item) => item.type === type)
  const [value, setValue] = useState('')
  const [at, setAt] = useState(() => toLocalInputValue(new Date()))
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!type) return
    setValue('')
    setAt(toLocalInputValue(new Date()))
    setDescription('')
  }, [type])

  if (!type || !def) return null

  const handleSave = async () => {
    setSaving(true)
    try {
      const parsedValue =
        def.valueUnit && value.trim() !== '' ? Number(value) : undefined
      if (def.valueUnit && (parsedValue === undefined || Number.isNaN(parsedValue))) {
        window.alert(`Please enter a valid ${def.valueLabel ?? 'value'}`)
        return
      }
      await db.logs.put({
        id: crypto.randomUUID(),
        type,
        value: parsedValue,
        unit: def.valueUnit,
        at: new Date(at).toISOString(),
        description: description.trim(),
      })
      onClose()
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
              onChange={(e) => setValue(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-ink outline-none focus:border-primary"
              placeholder={`e.g. ${def.type === 'weight' ? '10.2' : '82'}`}
            />
          </label>
        ) : null}

        <label className="block text-sm font-medium text-ink">
          Time
          <input
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-ink outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Description{def.needsDescription ? '' : ' (optional)'}
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save log'}
        </button>
      </div>
    </Sheet>
  )
}
