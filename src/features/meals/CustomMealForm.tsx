import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, X } from 'lucide-react'
import { PhotoPicker, Sheet } from '@/components'
import { db, type Meal, type OtherIngredient } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import { nutrientsForMeal } from '@/lib/mealNutrients'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface CustomMealFormProps {
  open: boolean
  onClose: () => void
  mealId?: string | null
}

const LABEL_COLORS = ['#8a2be2', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#ec4899']

export function CustomMealForm({ open, onClose, mealId = null }: CustomMealFormProps) {
  return (
    <Sheet
      open={open}
      title={mealId ? 'Edit meal' : 'Custom meal'}
      onClose={onClose}
    >
      {open ? (
        <CustomMealFormFields key={mealId ?? 'new'} mealId={mealId} onClose={onClose} />
      ) : null}
    </Sheet>
  )
}

function CustomMealFormFields({
  mealId,
  onClose,
}: {
  mealId: string | null
  onClose: () => void
}) {
  const ingredients = useLiveQuery(() => db.ingredients.orderBy('name').toArray(), [])
  const nutrients = useLiveQuery(() => db.nutrients.orderBy('order').toArray(), []) ?? []
  const mealCategories =
    useLiveQuery(() => db.mealCategories.orderBy('order').toArray(), []) ?? []
  const mealLabels = useLiveQuery(() => db.mealLabels.orderBy('order').toArray(), []) ?? []
  const existingMeal = useLiveQuery(
    () => (mealId ? db.meals.get(mealId) : undefined),
    [mealId],
  )

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [mainIds, setMainIds] = useState<string[]>([])
  const [otherRows, setOtherRows] = useState<OtherIngredient[]>([])
  const [babyFavorite, setBabyFavorite] = useState(false)
  const [favorite, setFavorite] = useState(false)
  const [paused, setPaused] = useState(false)
  const [imageBlob, setImageBlob] = useState<Blob | undefined>()
  const [mealCategoryId, setMealCategoryId] = useState<string>('')
  const [labelIds, setLabelIds] = useState<string[]>([])
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newLabelName, setNewLabelName] = useState('')
  const [hydrated, setHydrated] = useState(!mealId)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!mealId) {
      setHydrated(true)
      return
    }
    if (!existingMeal) return
    setName(existingMeal.name)
    setDescription(existingMeal.description)
    setMainIds(existingMeal.mainIngredientIds)
    setOtherRows(existingMeal.otherIngredients)
    setBabyFavorite(existingMeal.babyFavorite)
    setFavorite(existingMeal.favorite)
    setPaused(existingMeal.paused ?? false)
    setImageBlob(existingMeal.imageBlob)
    setMealCategoryId(existingMeal.mealCategoryId ?? '')
    setLabelIds(existingMeal.labelIds ?? [])
    setHydrated(true)
  }, [mealId, existingMeal])

  const ingredientOptions = useMemo(() => ingredients ?? [], [ingredients])
  const ingredientsById = useMemo(
    () => new Map(ingredientOptions.map((item) => [item.id, item])),
    [ingredientOptions],
  )
  const nutrientsById = useMemo(
    () => new Map(nutrients.map((item) => [item.id, item])),
    [nutrients],
  )
  const derivedNutrients = useMemo(
    () =>
      nutrientsForMeal(
        { mainIngredientIds: mainIds, otherIngredients: otherRows },
        ingredientsById,
        nutrientsById,
      ),
    [mainIds, otherRows, ingredientsById, nutrientsById],
  )
  const otherSelectable = useMemo(
    () => ingredientOptions.filter((i) => !mainIds.includes(i.id)),
    [ingredientOptions, mainIds],
  )
  const previewUrl = useMediaUrl(
    hydrated ? (imageBlob ? undefined : existingMeal?.imageUrl) : undefined,
    imageBlob,
  )

  const toggleMain = (id: string) => {
    setMainIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
    setOtherRows((prev) => prev.filter((row) => row.ingredientId !== id))
  }

  const toggleLabel = (id: string) => {
    setLabelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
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

  const addCategory = async () => {
    const trimmed = newCategoryName.trim()
    if (!trimmed) return
    const id = crypto.randomUUID()
    const maxOrder = mealCategories.reduce((max, c) => Math.max(max, c.order), -1)
    await db.mealCategories.put({ id, name: trimmed, order: maxOrder + 1 })
    setMealCategoryId(id)
    setNewCategoryName('')
  }

  const addLabel = async () => {
    const trimmed = newLabelName.trim()
    if (!trimmed) return
    const id = crypto.randomUUID()
    const maxOrder = mealLabels.reduce((max, c) => Math.max(max, c.order), -1)
    const color = LABEL_COLORS[mealLabels.length % LABEL_COLORS.length]
    await db.mealLabels.put({ id, name: trimmed, color, order: maxOrder + 1 })
    setLabelIds((prev) => [...prev, id])
    setNewLabelName('')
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
      const payload: Omit<Meal, 'id'> & { id?: string } = {
        name: trimmed,
        mainIngredientIds: mainIds,
        otherIngredients: otherRows.filter((row) => row.ingredientId),
        description: description.trim(),
        imageBlob,
        babyFavorite,
        favorite,
        paused,
        isCustom: existingMeal?.isCustom ?? true,
        sortOrder: existingMeal?.sortOrder ?? 0,
        mealCategoryId: mealCategoryId || undefined,
        labelIds,
        imageUrl: imageBlob ? undefined : existingMeal?.imageUrl,
      }

      if (mealId && existingMeal) {
        await db.meals.update(mealId, payload)
      } else {
        const existing = await db.meals.toArray()
        const maxOrder = existing.reduce((max, m) => Math.max(max, m.sortOrder), -1)
        await db.meals.put({
          id: crypto.randomUUID(),
          ...payload,
          isCustom: true,
          sortOrder: maxOrder + 1,
        })
      }
      onClose()
    } catch {
      setError('Could not save meal.')
    } finally {
      setSaving(false)
    }
  }

  if (mealId && !hydrated) {
    return <p className="py-6 text-center text-sm text-muted">Loading meal…</p>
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
        <span className="text-sm font-medium text-ink">Category</span>
        <select
          value={mealCategoryId}
          onChange={(e) => setMealCategoryId(e.target.value)}
          className="w-full rounded-2xl border border-border bg-lilac-soft px-3 py-2.5 text-sm outline-none focus:border-primary"
        >
          <option value="">None</option>
          {mealCategories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New custom category"
            className="min-w-0 flex-1 rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => void addCategory()}
            className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white"
          >
            <Plus className="size-3.5" />
            Add
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-ink">Labels</span>
        <div className="flex flex-wrap gap-2">
          {mealLabels.map((label) => {
            const active = labelIds.includes(label.id)
            return (
              <button
                key={label.id}
                type="button"
                onClick={() => toggleLabel(label.id)}
                className={[
                  'rounded-full px-3 py-1 text-xs font-semibold',
                  active ? 'text-white' : 'border border-border bg-surface text-ink',
                ].join(' ')}
                style={active ? { backgroundColor: label.color } : undefined}
              >
                {label.name}
              </button>
            )
          })}
        </div>
        <div className="flex gap-2">
          <input
            value={newLabelName}
            onChange={(e) => setNewLabelName(e.target.value)}
            placeholder="New label"
            className="min-w-0 flex-1 rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => void addLabel()}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink"
          >
            <Plus className="size-3.5" />
            Label
          </button>
        </div>
      </div>

      {derivedNutrients.length > 0 ? (
        <div className="space-y-2">
          <span className="text-sm font-medium text-ink">Nutrients</span>
          <div className="flex flex-wrap gap-2">
            {derivedNutrients.map((nutrient) => (
              <span
                key={nutrient.id}
                className="rounded-full border border-border bg-lilac-soft px-3 py-1 text-xs font-semibold text-ink"
              >
                {nutrient.name}
              </span>
            ))}
          </div>
        </div>
      ) : null}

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
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={paused}
            onChange={(e) => setPaused(e.target.checked)}
            className="size-4 accent-primary"
          />
          Paused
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
