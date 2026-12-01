import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { X } from 'lucide-react'
import { PhotoPicker, Sheet } from '@/components'
import { db, type OtherIngredient } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface CustomMealFormProps {
  open: boolean
  onClose: () => void
}

function CustomMealFormFields({ onClose }: { onClose: () => void }) {
  const ingredients = useLiveQuery(() => db.ingredients.orderBy('name').toArray(), [])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [mainIds, setMainIds] = useState<string[]>([])
  const [otherRows, setOtherRows] = useState<OtherIngredient[]>([])
  const [babyFavorite, setBabyFavorite] = useState(false)
  const [favorite, setFavorite] = useState(false)
  const [imageBlob, setImageBlob] = useState<Blob | undefined>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ingredientOptions = useMemo(() => ingredients ?? [], [ingredients])
  const previewUrl = useMediaUrl(undefined, imageBlob)

  const otherSelectable = useMemo(
    () => ingredientOptions.filter((i) => !mainIds.includes(i.id)),
    [ingredientOptions, mainIds],
  )

  const toggleMain = (id: string) => {
    setMainIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
    setOtherRows((prev) => prev.filter((row) => row.ingredientId !== id))
  }

  const addOther = () => {
    const first = otherSelectable.find(
      (i) => !otherRows.some((row) => row.ingredientId === i.id),
    )
    if (!first) {
      setError(
        otherSelectable.length === 0
          ? 'No ingredients left to add. Pick fewer main ingredients first.'
          : 'All available ingredients are already listed.',
      )
      return
    }
    setError(null)
    setOtherRows((prev) => [...prev, { ingredientId: first.id, qty: 1, unit: 'g' }])
  }

  const handlePick = async (file: File) => {
    try {
      const blob = await compressImage(file)
      setImageBlob(blob)
    } catch {
      setError('Could not process that image.')
    }
  }

  const handleSave = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Name is required.')
      return
    }
    if (mainIds.length === 0) {
      setError('Pick at least one main ingredient.')
      return
    }
    const invalidQty = otherRows.some(
      (row) => !Number.isFinite(row.qty) || row.qty <= 0,
    )
    if (invalidQty) {
      setError('Other ingredient quantities must be greater than 0.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const existing = await db.meals.toArray()
      const maxOrder = existing.reduce((max, m) => Math.max(max, m.sortOrder), -1)
      await db.meals.put({
        id: crypto.randomUUID(),
        name: trimmed,
        mainIngredientIds: mainIds,
        otherIngredients: otherRows.filter((row) => row.ingredientId),
        description: description.trim(),
        imageBlob,
        babyFavorite,
        favorite,
        isCustom: true,
        sortOrder: maxOrder + 1,
      })
      onClose()
    } catch {
      setError('Could not save meal.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm font-medium text-ink">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-2xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
          placeholder="e.g. Soft chicken mash"
        />
      </label>

      <div className="space-y-2">
        <span className="text-sm font-medium text-ink">Main ingredients</span>
        <div className="relative">
          <div className="flex max-h-52 flex-wrap gap-2 overflow-y-auto pb-3">
            {ingredientOptions.map((ing) => {
              const active = mainIds.includes(ing.id)
              return (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => toggleMain(ing.id)}
                  className={[
                    'rounded-full border px-3 py-1 text-xs font-medium',
                    active
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-surface text-ink',
                  ].join(' ')}
                >
                  {ing.name}
                </button>
              )
            })}
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-surface to-transparent"
            aria-hidden
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-ink">Other ingredients</span>
          <button type="button" onClick={addOther} className="text-xs font-semibold text-primary">
            + Add
          </button>
        </div>
        <div className="space-y-2">
          {otherRows.map((row, index) => (
            <div key={`${row.ingredientId}-${index}`} className="flex items-center gap-2">
              <select
                value={row.ingredientId}
                onChange={(e) => {
                  const next = [...otherRows]
                  next[index] = { ...row, ingredientId: e.target.value }
                  setOtherRows(next)
                }}
                className="min-w-0 flex-1 rounded-xl border border-border bg-lilac-soft px-2 py-2 text-sm"
              >
                {ingredientOptions
                  .filter(
                    (i) =>
                      !mainIds.includes(i.id) &&
                      (i.id === row.ingredientId ||
                        !otherRows.some((r) => r.ingredientId === i.id)),
                  )
                  .map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
              </select>
              <input
                type="number"
                min={0.01}
                step="any"
                value={row.qty}
                onChange={(e) => {
                  const next = [...otherRows]
                  const qty = Number(e.target.value)
                  next[index] = {
                    ...row,
                    qty: Number.isFinite(qty) ? qty : 0,
                  }
                  setOtherRows(next)
                  setError(null)
                }}
                className="w-16 rounded-xl border border-border bg-lilac-soft px-2 py-2 text-sm"
              />
              <input
                value={row.unit}
                onChange={(e) => {
                  const next = [...otherRows]
                  next[index] = { ...row, unit: e.target.value }
                  setOtherRows(next)
                }}
                className="w-14 rounded-xl border border-border bg-lilac-soft px-2 py-2 text-sm"
                placeholder="g"
              />
              <button
                type="button"
                aria-label="Remove"
                onClick={() => setOtherRows((prev) => prev.filter((_, i) => i !== index))}
                className="rounded-full p-1.5 text-muted hover:bg-lilac"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-ink">Description</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-2xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
      </label>

      <PhotoPicker
        label="Meal photo"
        previewUrl={previewUrl}
        onPick={(file) => void handlePick(file)}
      />

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={favorite}
            onChange={(e) => setFavorite(e.target.checked)}
            className="size-4 accent-primary"
          />
          Favorite
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={babyFavorite}
            onChange={(e) => setBabyFavorite(e.target.checked)}
            className="size-4 accent-primary"
          />
          Baby favorite
        </label>
      </div>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? 'Saving…' : 'Save meal'}
      </button>
    </div>
  )
}

export function CustomMealForm({ open, onClose }: CustomMealFormProps) {
  const [formKey, setFormKey] = useState(0)

  return (
    <Sheet
      open={open}
      title="Custom meal"
      onClose={() => {
        setFormKey((k) => k + 1)
        onClose()
      }}
    >
      {open ? <CustomMealFormFields key={formKey} onClose={onClose} /> : null}
    </Sheet>
  )
}
