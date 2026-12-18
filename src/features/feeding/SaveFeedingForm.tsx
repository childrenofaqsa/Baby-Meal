import { useState } from 'react'
import { format } from 'date-fns'
import { PhotoPicker, Sheet } from '@/components'
import { db, type AmountUnit } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import { useMediaUrl } from '@/lib/useMediaUrl'

const FEEDING_TYPE_OPTIONS = [
  'Puree',
  'Breast milk',
  'Formula',
  'Solid',
  'Snack',
  'Water',
  'Juice',
  'Soup',
  'Other',
] as const

interface SaveFeedingFormProps {
  open: boolean
  onClose: () => void
}

export function SaveFeedingForm({ open, onClose }: SaveFeedingFormProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Save new feeding">
      {open ? <SaveFeedingFields key="new-feeding" onClose={onClose} /> : null}
    </Sheet>
  )
}

function SaveFeedingFields({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [customType, setCustomType] = useState('')
  const [amount, setAmount] = useState('')
  const [unit, setUnit] = useState<AmountUnit>('g')
  const [time, setTime] = useState(() => format(new Date(), "yyyy-MM-dd'T'HH:mm"))
  const [note, setNote] = useState('')
  const [beforeBlob, setBeforeBlob] = useState<Blob | undefined>()
  const [afterBlob, setAfterBlob] = useState<Blob | undefined>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const beforeUrl = useMediaUrl(undefined, beforeBlob)
  const afterUrl = useMediaUrl(undefined, afterBlob)

  const pick = async (which: 'before' | 'after', file: File) => {
    try {
      const blob = await compressImage(file)
      if (which === 'before') setBeforeBlob(blob)
      else setAfterBlob(blob)
    } catch {
      setError('Could not process that image.')
    }
  }

  const handleSave = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Food name is required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const serveAt = new Date(time).toISOString()
      const date = format(new Date(time), 'yyyy-MM-dd')
      const amountNum = amount.trim() === '' ? undefined : Number(amount)
      const resolvedType =
        selectedType === 'Other' ? customType.trim() : selectedType.trim()
      await db.feedingEntries.put({
        id: crypto.randomUUID(),
        date,
        name: trimmed,
        type: resolvedType || undefined,
        amount:
          amountNum !== undefined && Number.isFinite(amountNum) ? amountNum : undefined,
        unit,
        serveAt,
        beforePhoto: beforeBlob,
        afterPhoto: afterBlob,
        note: note.trim(),
        status: 'ready',
        isUnplanned: true,
        sourcePlanEntryIds: [],
      })
      onClose()
    } catch {
      setError('Could not save feeding.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Food / foods name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
      </label>

      <div className="space-y-2">
        <span className="block text-xs font-medium text-muted">Type (optional)</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Feeding type">
          {FEEDING_TYPE_OPTIONS.map((option) => {
            const active = selectedType === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedType(active ? '' : option)}
                className={[
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-lilac-soft text-ink hover:bg-lilac',
                ].join(' ')}
              >
                {option}
              </button>
            )
          })}
        </div>
        {selectedType === 'Other' ? (
          <input
            value={customType}
            onChange={(e) => setCustomType(e.target.value)}
            placeholder="Enter custom type"
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
          />
        ) : null}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Amount</span>
          <input
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Unit</span>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as AmountUnit)}
            className="h-[42px] rounded-xl border border-border bg-lilac-soft px-3 text-sm outline-none focus:border-primary"
          >
            <option value="g">g</option>
            <option value="ml">ml</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Time</span>
        <input
          type="datetime-local"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Note (optional)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Add any details about this feeding…"
          className="w-full resize-none rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
      </label>

      <PhotoPicker
        label="Before-eating plate"
        previewUrl={beforeUrl}
        onPick={(file) => void pick('before', file)}
      />
      <PhotoPicker
        label="After-eating plate"
        previewUrl={afterUrl}
        onPick={(file) => void pick('after', file)}
      />

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? 'Saving…' : 'Save feeding'}
      </button>
    </div>
  )
}
