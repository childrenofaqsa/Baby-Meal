import { useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { GripVertical, Search } from 'lucide-react'
import { PageHeader, SortableGrid } from '@/components'
import { db, type Ingredient } from '@/db'
import { useSelectionStore } from '@/stores/selectionStore'
import { CategoryChips } from './CategoryChips'
import { IngredientCard } from './IngredientCard'

export function IngredientsView() {
  const navigate = useNavigate()
  const searchRef = useRef<HTMLInputElement>(null)
  const [categoryId, setCategoryId] = useState<string | 'all'>('all')
  const [reorderMode, setReorderMode] = useState(false)
  const [query, setQuery] = useState('')

  const categories = useLiveQuery(
    () => db.categories.orderBy('order').toArray(),
    [],
  )
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), [])
  const isLoading = ingredients === undefined

  const selectedIngredientIds = useSelectionStore((s) => s.selectedIngredientIds)
  const toggleIngredient = useSelectionStore((s) => s.toggleIngredient)
  const setSource = useSelectionStore((s) => s.setSource)
  const clearMeals = useSelectionStore((s) => s.clearMeals)

  const sortedCategories = useMemo(() => categories ?? [], [categories])

  const visible = useMemo(() => {
    const list = [...(ingredients ?? [])]
    list.sort((a, b) => {
      if (!reorderMode && a.favorite !== b.favorite) return a.favorite ? -1 : 1
      return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
    })

    const q = query.trim().toLowerCase()
    return list.filter((item) => {
      if (categoryId !== 'all' && item.categoryId !== categoryId) return false
      if (q && !item.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [ingredients, categoryId, query, reorderMode])

  const grouped = useMemo(() => {
    if (categoryId !== 'all' || reorderMode) return null
    const byCat = new Map<string, Ingredient[]>()
    for (const cat of sortedCategories) byCat.set(cat.id, [])
    for (const item of visible) {
      const bucket = byCat.get(item.categoryId)
      if (bucket) bucket.push(item)
      else byCat.set(item.categoryId, [item])
    }
    return sortedCategories
      .map((cat) => ({ category: cat, items: byCat.get(cat.id) ?? [] }))
      .filter((g) => g.items.length > 0)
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
    // When filtering, merge reordered visible slice back into full sort space.
    const all = [...(ingredients ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
    const visibleIds = new Set(items.map((i) => i.id))
    const others = all.filter((i) => !visibleIds.has(i.id))
    const next = [...items, ...others]
    await persistOrder(next)
  }

  const toggleFavorite = async (ingredient: Ingredient) => {
    await db.ingredients.update(ingredient.id, { favorite: !ingredient.favorite })
  }

  const goToMatchingMeals = () => {
    clearMeals()
    setSource('ingredients')
    void navigate('/select-meals')
  }

  return (
    <div className="relative flex min-h-full flex-col pb-24">
      <PageHeader
        title="Ingredients"
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setReorderMode((v) => !v)}
              className={[
                'rounded-full px-3 py-1.5 text-xs font-semibold',
                reorderMode ? 'bg-white text-primary' : 'bg-white/15 text-white',
              ].join(' ')}
            >
              {reorderMode ? 'Done' : 'Reorder'}
            </button>
            <button
              type="button"
              onClick={() => searchRef.current?.focus()}
              className="rounded-full bg-white/15 p-2 text-white"
              aria-label="Search ingredients"
            >
              <Search className="size-4" />
            </button>
          </div>
        }
      />

      <div className="px-4 pt-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ingredients"
            className="w-full rounded-2xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary"
          />
        </label>
      </div>

      <CategoryChips
        categories={sortedCategories}
        activeId={categoryId}
        onChange={(id) => {
          setCategoryId(id)
          if (id !== 'all') setReorderMode(false)
        }}
      />

      {reorderMode ? (
        <p className="flex items-center gap-1.5 px-4 pb-2 text-xs text-muted">
          <GripVertical className="size-3.5" />
          Drag cards to change order
        </p>
      ) : null}

      <div className="flex-1 space-y-5 px-4 pb-4">
        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted">Loading ingredients…</p>
        ) : (
          <>
            {grouped ? (
              grouped.map(({ category, items }) => (
                <section key={category.id}>
                  <h2 className="mb-2 text-sm font-bold text-ink">{category.name}</h2>
                  <div className="grid grid-cols-3 gap-3">
                    {items.map((ingredient) => (
                      <IngredientCard
                        key={ingredient.id}
                        ingredient={ingredient}
                        selected={selectedIngredientIds.includes(ingredient.id)}
                        reorderMode={false}
                        onToggleSelect={() => toggleIngredient(ingredient.id)}
                        onToggleFavorite={() => void toggleFavorite(ingredient)}
                      />
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <SortableGrid
                items={visible}
                disabled={!reorderMode}
                onReorder={(items) => void handleReorder(items)}
                renderItem={(ingredient) => (
                  <IngredientCard
                    ingredient={ingredient}
                    selected={selectedIngredientIds.includes(ingredient.id)}
                    reorderMode={reorderMode}
                    onToggleSelect={() => toggleIngredient(ingredient.id)}
                    onToggleFavorite={() => void toggleFavorite(ingredient)}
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
    </div>
  )
}
