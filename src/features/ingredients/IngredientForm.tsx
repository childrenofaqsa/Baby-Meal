import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { PhotoPicker, Sheet } from '@/components'
import { db, type Ingredient } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import { useMediaUrl } from '@/lib/useMediaUrl'
import { useSelectionStore } from '@/stores/selectionStore'

interface IngredientFormProps {
  open: boolean
  ingredient: Ingredient | null
  onClose: () => void
}

export function IngredientForm({ open, ingredient, onClose }: IngredientFormProps) {
  return (
    <Sheet open={open} onClose={onClose} title={ingredient ? 'Edit ingredient' : 'Add ingredient'}>
      {open ? <IngredientFormFields key={ingredient?.id ?? 'new'} ingredient={ingredient} onClose={onClose} /> : null}
    </Sheet>
  )
}

function IngredientFormFields({
  ingredient,
  onClose,
}: {
  ingredient: Ingredient | null
  onClose: () => void
}) {
  const categories = useLiveQuery(() => db.categories.orderBy('order').toArray(), []) ?? []
  const nutrients = useLiveQuery(() => db.nutrients.orderBy('order').toArray(), []) ?? []
  const [name, setName] = useState(ingredient?.name ?? '')
  const [categoryId, setCategoryId] = useState(ingredient?.categoryId ?? '')
  const [nutrientIds, setNutrientIds] = useState<string[]>(ingredient?.nutrientIds ?? [])
  const [imageBlob, setImageBlob] = useState<Blob | undefined>(ingredient?.imageBlob)
  const [clearRemoteImage, setClearRemoteImage] = useState(false)
  const [paused, setPaused] = useState(ingredient?.paused ?? false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ingredient && categories[0] && !categoryId) {
      setCategoryId(categories[0].id)
    }
  }, [categories, categoryId, ingredient])

  const previewUrl = useMediaUrl(
    clearRemoteImage ? undefined : ingredient?.imageUrl,
    imageBlob ?? (clearRemoteImage ? undefined : ingredient?.imageBlob),
  )

  const toggleNutrient = (id: string) => {
    setNutrientIds((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id],
    )
  }

  const handlePick = async (file: File) => {
    try {
      const blob = await compressImage(file)
      setImageBlob(blob)
      setClearRemoteImage(true)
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
    if (categories.length > 0 && !categoryId) {
      setError('Pick a type / category.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      if (ingredient) {
        const patch: Partial<Ingredient> = {
          name: trimmed,
          categoryId,
          paused,
          nutrientIds,
        }
        if (imageBlob) {
          patch.imageBlob = imageBlob
          patch.imageUrl = undefined
        } else if (clearRemoteImage) {
          patch.imageBlob = undefined
          patch.imageUrl = undefined
        }
        await db.ingredients.update(ingredient.id, patch)
      } else {
        const existing = await db.ingredients.toArray()
        const maxOrder = existing.reduce((max, i) => Math.max(max, i.sortOrder), -1)
        await db.ingredients.put({
          id: crypto.randomUUID(),
          name: trimmed,
          categoryId,
          imageBlob,
          favorite: false,
          sortOrder: maxOrder + 1,
          paused,
          minimized: false,
          nutrientIds,
        })
      }
      onClose()
    } catch {
      setError('Could not save ingredient.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!ingredient) return
    if (!window.confirm(`Delete “${ingredient.name}”?`)) return
    await db.ingredients.delete(ingredient.id)
    const { selectedIngredientIds, setSelectedIngredientIds } = useSelectionStore.getState()
    if (selectedIngredientIds.includes(ingredient.id)) {
      setSelectedIngredientIds(selectedIngredientIds.filter((id) => id !== ingredient.id))
    }
    onClose()
  }

  const hasCurrentCategory = categories.some((cat) => cat.id === categoryId)

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Type</span>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
        >
          {!hasCurrentCategory ? <option value="">Uncategorized</option> : null}
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ingredient name"
          className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
        />
      </label>

      <PhotoPicker label="Image" previewUrl={previewUrl} onPick={(file) => void handlePick(file)} />

      <div>
        <span className="mb-1.5 block text-xs font-medium text-muted">Nutrients</span>
        <div className="flex flex-wrap gap-1.5">
          {nutrients.map((nutrient) => {
            const active = nutrientIds.includes(nutrient.id)
            return (
              <button
                key={nutrient.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleNutrient(nutrient.id)}
                className={[
                  'rounded-full px-2.5 py-1 text-xs font-semibold',
                  active
                    ? 'bg-primary text-white'
                    : 'border border-border bg-lilac-soft text-ink',
                ].join(' ')}
              >
                {nutrient.name}
              </button>
            )
          })}
        </div>
        {nutrients.length === 0 ? (
          <p className="mt-1 text-xs text-muted">Add nutrients in Settings first.</p>
        ) : null}
      </div>

      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={paused}
          onChange={(e) => setPaused(e.target.checked)}
          className="size-4 accent-[var(--color-primary)]"
        />
        Paused
      </label>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        {ingredient ? (
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="rounded-2xl border border-danger/30 px-4 py-3 text-sm font-semibold text-danger"
          >
            Remove ingredient
          </button>
        ) : null}
      </div>
    </div>
  )
}
