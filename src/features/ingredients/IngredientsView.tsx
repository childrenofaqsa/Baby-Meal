import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { AppTabHeader, SortableGrid } from '@/components'
import {
  db,
  ingredientGridColsClass,
  ingredientImageSizeRem,
  type Category,
  type Ingredient,
} from '@/db'
import { CategoryManager } from '@/features/settings'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { useSelectionStore } from '@/stores/selectionStore'
import { CategoryChips } from './CategoryChips'
import { IngredientCard } from './IngredientCard'
import { IngredientForm } from './IngredientForm'

const UNCATEGORIZED_CATEGORY: Category = {
  id: '__uncategorized__',
  name: 'Uncategorized',
  order: Number.MAX_SAFE_INTEGER,
}

export function IngredientsView() {
  const navigate = useNavigate()
  const settings = useAppSettings()
  const [categoryId, setCategoryId] = useState<string | 'all'>('all')
  const [reorderMode, setReorderMode] = useState(false)
  const [manageTypesOpen, setManageTypesOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Ingredient | null>(null)

  useEffect(() => {
    if (settings.customizeTab === 'ingredients') {
      setReorderMode(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const categories = useLiveQuery(
    () => db.categories.orderBy('order').toArray(),
    [],
  )
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), [])
  const isLoading = ingredients === undefined

  const selectedIngredientIds = useSelectionStore((s) => s.selectedIngredientIds)
  const setSelectedIngredientIds = useSelectionStore((s) => s.setSelectedIngredientIds)
  const toggleIngredient = useSelectionStore((s) => s.toggleIngredient)
  const setSource = useSelectionStore((s) => s.setSource)
  const clearMeals = useSelectionStore((s) => s.clearMeals)

  const sortedCategories = useMemo(() => categories ?? [], [categories])
  const imageSizeRem = ingredientImageSizeRem(settings.ingredientsZoom)
  const gridClass = `grid ${ingredientGridColsClass(settings.ingredientsZoom)} gap-3`

  useEffect(() => {
    if (
      categoryId !== 'all' &&
      categories !== undefined &&
      !categories.some((c) => c.id === categoryId)
    ) {
      setCategoryId('all')
    }
  }, [categoryId, categories])

  const visible = useMemo(() => {
    const list = [...(ingredients ?? [])]
    list.sort((a, b) => {
      if (!reorderMode && a.favorite !== b.favorite) return a.favorite ? -1 : 1
      return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
    })

    const q = query.trim().toLowerCase()
    return list.filter((item) => {
      // Customize (reorder) always includes paused items.
      if (!reorderMode && !settings.showPausedItems && item.paused) return false
      if (categoryId !== 'all' && item.categoryId !== categoryId) return false
      if (q && !item.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [ingredients, categoryId, query, reorderMode, settings.showPausedItems])

  const grouped = useMemo(() => {
    if (categoryId !== 'all' || reorderMode) return null
    const byCat = new Map<string, Ingredient[]>()
    const knownIds = new Set(sortedCategories.map((c) => c.id))
    for (const cat of sortedCategories) byCat.set(cat.id, [])
    const uncategorized: Ingredient[] = []

    for (const item of visible) {
      if (knownIds.has(item.categoryId)) {
        byCat.get(item.categoryId)!.push(item)
      } else {
        uncategorized.push(item)
      }
    }

    const groups = sortedCategories
      .map((cat) => ({ category: cat, items: byCat.get(cat.id) ?? [] }))
      .filter((g) => g.items.length > 0)

    if (uncategorized.length > 0) {
      groups.push({ category: UNCATEGORIZED_CATEGORY, items: uncategorized })
    }
    return groups
  }, [visible, sortedCategories, categoryId, reorderMode])

  const selectedCount = selectedIngredientIds.length

  const persistOrder = async (items: Ingredient[]) => {
    await db.transaction('rw', db.ingredients, async () => {
      await Promise.all(
        items.map((item, index) => db.ingredients.update(item.id, { sortOrder: index })),
      )
    })
  }

  const handleReorder = async (items: Ingredient[]) => {
    const all = [...(ingredients ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
    const visibleIds = new Set(items.map((i) => i.id))
    const others = all.filter((i) => !visibleIds.has(i.id))
    const next = [...items, ...others]
    await persistOrder(next)
  }

  const openEdit = (ingredient: Ingredient) => {
    setEditing(ingredient)
    setFormOpen(true)
  }

  const handleDeleteIngredient = async (ingredient: Ingredient) => {
    if (!window.confirm(`Delete “${ingredient.name}”?`)) return
    await db.ingredients.delete(ingredient.id)
    if (selectedIngredientIds.includes(ingredient.id)) {
      setSelectedIngredientIds(selectedIngredientIds.filter((id) => id !== ingredient.id))
    }
  }

  const goToMatchingMeals = () => {
    clearMeals()
    setSource('ingredients')
    void navigate('/select-meals')
  }

  return (
    <div className="relative flex min-h-full flex-col pb-24">
      <AppTabHeader
        title="Ingredients"
        searchQuery={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search ingredients"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <button
          type="button"
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white"
        >
          <Plus className="size-4" />
          Add ingredient
        </button>
        {reorderMode ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setManageTypesOpen((prev) => !prev)}
              aria-expanded={manageTypesOpen}
              className={[
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold',
                manageTypesOpen
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-surface text-ink',
              ].join(' ')}
            >
              <SlidersHorizontal className="size-3.5" />
              Manage types
            </button>
            <button
              type="button"
              onClick={() => {
                setReorderMode(false)
                setManageTypesOpen(false)
              }}
              className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink"
            >
              Done
            </button>
          </div>
        ) : null}
      </div>

      {reorderMode && manageTypesOpen ? (
        <div className="mx-4 mt-3 rounded-2xl border border-border bg-lilac-soft/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Ingredient types</h2>
            <span className="text-[11px] text-muted">Drag or use arrows to sort</span>
          </div>
          <CategoryManager />
        </div>
      ) : null}

      <CategoryChips
        categories={sortedCategories}
        activeId={categoryId}
        onChange={(id) => {
          setCategoryId(id)
          if (id !== 'all') {
            setReorderMode(false)
            setManageTypesOpen(false)
          }
        }}
      />

      <div className="flex-1 space-y-5 px-4 pb-4">
        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted">Loading ingredients…</p>
        ) : (
          <>
            {grouped ? (
              grouped.map(({ category, items }) => (
                <section key={category.id}>
                  <h2 className="mb-2 text-sm font-bold text-ink">{category.name}</h2>
                  <div className={gridClass}>
                    {items.map((ingredient) => (
                      <IngredientCard
                        key={ingredient.id}
                        ingredient={ingredient}
                        selected={selectedIngredientIds.includes(ingredient.id)}
                        reorderMode={false}
                        imageSizeRem={imageSizeRem}
                        onToggleSelect={() => toggleIngredient(ingredient.id)}
                        onEdit={() => openEdit(ingredient)}
                      />
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <SortableGrid
                items={visible}
                className={gridClass}
                disabled={!reorderMode}
                onReorder={(items) => void handleReorder(items)}
                renderItem={(ingredient) => (
                  <IngredientCard
                    ingredient={ingredient}
                    selected={selectedIngredientIds.includes(ingredient.id)}
                    reorderMode={reorderMode}
                    imageSizeRem={imageSizeRem}
                    onToggleSelect={() => toggleIngredient(ingredient.id)}
                    onEdit={() => openEdit(ingredient)}
                    onDelete={
                      reorderMode ? () => void handleDeleteIngredient(ingredient) : undefined
                    }
                  />
                )}
              />
            )}

            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">No ingredients found.</p>
            ) : null}
          </>
        )}
      </div>

      {selectedCount > 0 && !reorderMode ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[4.25rem] z-30 flex justify-center px-4">
          <button
            type="button"
            onClick={goToMatchingMeals}
            className="pointer-events-auto w-full max-w-lg rounded-2xl bg-primary px-4 py-3.5 text-center text-base font-semibold text-white shadow-lg shadow-primary/30"
          >
            See meals ({selectedCount})
          </button>
        </div>
      ) : null}

      <IngredientForm
        open={formOpen}
        ingredient={editing}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
      />
    </div>
  )
}
