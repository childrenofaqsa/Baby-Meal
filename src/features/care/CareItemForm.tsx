import { useState } from 'react'
import { PhotoPicker, Sheet } from '@/components'
import { db, type CareHabit, type CareRecurrence, type Supplement, type WeekDay } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import { useMediaUrl } from '@/lib/useMediaUrl'
import { CARE_ICON_NAMES, CARE_ICONS } from './careIcons'
import { WEEK_DAY_OPTIONS, normalizeWeekDays } from './careRecurrence'

export type CareKind = 'supplement' | 'habit'

interface CareItemFormProps {
  open: boolean
  kind: CareKind
  item: Supplement | CareHabit | null
  onClose: () => void
}

const RECURRENCES: { value: CareRecurrence; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekly', label: 'Weekly' },
]

const fieldClass =
  'w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary'

const ALL_WEEK_DAYS: WeekDay[] = [0, 1, 2, 3, 4, 5, 6]

function defaultWeekDays(item: Supplement | CareHabit | null): WeekDay[] {
  if (item?.recurrence === 'weekly') {
    const existing = normalizeWeekDays(item.weekDays)
    // Legacy weekly rows had no weekDays and showed every day — keep that when editing.
    return existing.length > 0 ? existing : ALL_WEEK_DAYS
  }
  return [new Date().getDay() as WeekDay]
}

export function CareItemForm({ open, kind, item, onClose }: CareItemFormProps) {
  const noun = kind === 'supplement' ? 'supplement' : 'habit'
  return (
    <Sheet open={open} onClose={onClose} title={item ? `Edit ${noun}` : `Add ${noun}`}>
      {open ? (
        <Fields key={item?.id ?? 'new'} kind={kind} item={item} onClose={onClose} />
      ) : null}
    </Sheet>
  )
}

function Fields({
  kind,
  item,
  onClose,
}: {
  kind: CareKind
  item: Supplement | CareHabit | null
  onClose: () => void
}) {
  const sup = kind === 'supplement' ? (item as Supplement | null) : null
  const habit = kind === 'habit' ? (item as CareHabit | null) : null
  const [name, setName] = useState(item?.name ?? '')
  const [amount, setAmount] = useState(sup?.amount ?? '')
  const [time, setTime] = useState(sup?.time ?? habit?.time ?? '08:00')
  const [recurrence, setRecurrence] = useState<CareRecurrence>(item?.recurrence ?? 'daily')
  const [weekDays, setWeekDays] = useState<WeekDay[]>(() => defaultWeekDays(item))
  const [icon, setIcon] = useState(item?.icon ?? (kind === 'supplement' ? 'Pill' : 'Sparkles'))
  const [imageBlob, setImageBlob] = useState<Blob | undefined>(item?.imageBlob)
  const [paused, setPaused] = useState(sup?.paused ?? false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const previewUrl = useMediaUrl(undefined, imageBlob)

  const handlePick = async (file: File) => {
    try {
      setImageBlob(await compressImage(file))
    } catch {
      setError('Could not process that image.')
    }
  }

  const selectRecurrence = (next: CareRecurrence) => {
    setRecurrence(next)
    if (next === 'weekly' && weekDays.length === 0) {
      setWeekDays([new Date().getDay() as WeekDay])
    }
  }

  const toggleWeekDay = (day: WeekDay) => {
    setWeekDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev
        return prev.filter((d) => d !== day)
      }
      return normalizeWeekDays([...prev, day])
    })
  }

  const handleSave = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Name is required.')
      return
    }
    if (recurrence === 'weekly' && weekDays.length === 0) {
      setError('Pick at least one weekday for weekly items.')
      return
    }
    setSaving(true)
    setError(null)
    const resolvedWeekDays = recurrence === 'weekly' ? normalizeWeekDays(weekDays) : []
    const resolvedTime = time || '08:00'
    try {
      if (kind === 'supplement') {
        const patch = {
          name: trimmed,
          amount: amount.trim(),
          time: resolvedTime,
          recurrence,
          weekDays: resolvedWeekDays,
          icon,
          imageBlob,
          paused,
        }
        if (item) {
          await db.supplements.update(item.id, patch)
        } else {
          const all = await db.supplements.toArray()
          const max = all.reduce((m, s) => Math.max(m, s.sortOrder), -1)
          await db.supplements.put({ id: crypto.randomUUID(), sortOrder: max + 1, ...patch })
        }
      } else {
        const patch = {
          name: trimmed,
          time: resolvedTime,
          recurrence,
          weekDays: resolvedWeekDays,
          icon,
          imageBlob,
        }
        if (item) {
          await db.careHabits.update(item.id, patch)
        } else {
          const all = await db.careHabits.toArray()
          const max = all.reduce((m, s) => Math.max(m, s.sortOrder), -1)
          await db.careHabits.put({ id: crypto.randomUUID(), sortOrder: max + 1, ...patch })
        }
      }
      onClose()
    } catch {
      setError('Could not save.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!item || !window.confirm(`Remove "${item.name}"?`)) return
    if (kind === 'supplement') await db.supplements.delete(item.id)
    else await db.careHabits.delete(item.id)
    await db.careLogs.where('itemId').equals(item.id).delete()
    onClose()
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={kind === 'supplement' ? 'e.g. Vitamin D' : 'e.g. Brush teeth'}
          className={fieldClass}
        />
      </label>

      {kind === 'supplement' ? (
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Amount</span>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 400 IU / 2 drops"
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Time</span>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={fieldClass}
            />
          </label>
        </div>
      ) : (
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Time</span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={fieldClass}
          />
        </label>
      )}

      <div>
        <span className="mb-1 block text-xs font-medium text-muted">Repeat</span>
        <div className="flex gap-2">
          {RECURRENCES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => selectRecurrence(r.value)}
              className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium ${
                recurrence === r.value
                  ? 'bg-primary text-white'
                  : 'border border-border bg-lilac-soft text-ink'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {recurrence === 'weekly' ? (
        <div>
          <span className="mb-1 block text-xs font-medium text-muted">Days of week</span>
          <div className="flex gap-1.5">
            {WEEK_DAY_OPTIONS.map((d) => {
              const active = weekDays.includes(d.value)
              return (
                <button
                  key={d.value}
                  type="button"
                  aria-label={d.label}
                  aria-pressed={active}
                  onClick={() => toggleWeekDay(d.value)}
                  className={`flex size-9 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? 'bg-primary text-white'
                      : 'border border-border bg-lilac-soft text-ink'
                  }`}
                >
                  {d.short}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      <div>
        <span className="mb-1 block text-xs font-medium text-muted">Icon</span>
        <div className="grid grid-cols-6 gap-2">
          {CARE_ICON_NAMES.map((n) => {
            const Icon = CARE_ICONS[n]
            return (
              <button
                key={n}
                type="button"
                aria-label={n}
                aria-pressed={icon === n}
                onClick={() => setIcon(n)}
                className={`flex size-10 items-center justify-center rounded-xl ${
                  icon === n ? 'bg-primary text-white' : 'bg-lilac text-primary'
                }`}
              >
                <Icon className="size-5" />
              </button>
            )
          })}
        </div>
      </div>

      <PhotoPicker
        label="Image (optional)"
        previewUrl={previewUrl}
        onPick={(f) => void handlePick(f)}
      />
      {imageBlob ? (
        <button
          type="button"
          onClick={() => setImageBlob(undefined)}
          className="text-xs font-medium text-primary"
        >
          Remove image
        </button>
      ) : null}

      {kind === 'supplement' ? (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={paused}
            onChange={(e) => setPaused(e.target.checked)}
            className="size-4 accent-[var(--color-primary)]"
          />
          Paused
        </label>
      ) : null}

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving.' : 'Save'}
        </button>
        {item ? (
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="rounded-2xl border border-danger/30 px-4 py-3 text-sm font-semibold text-danger"
          >
            Remove {kind}
          </button>
        ) : null}
      </div>
    </div>
  )
}
