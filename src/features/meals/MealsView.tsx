import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { AppTabHeader, SortableGrid } from '@/components'
import { db, type Meal, type Nutrient } from '@/db'
import { MealCategoryManager } from '@/features/settings'
import { clearCustomizeTab, useAppSettings } from '@/lib/appSettings'
import { nutrientsForMeal } from '@/lib/mealNutrients'
import { useSelectionStore } from '@/stores/selectionStore'
import { CustomMealForm } from './CustomMealForm'
import { MealListItem } from './MealListItem'

export function MealsView() {
  const navigate = useNavigate()
  const settings = useAppSettings()
  const [query, setQuery] = useState('')
  const [reorderMode, setReorderMode] = useState(false)
  const [manageTypesOpen, setManageTypesOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingMealId, setEditingMealId] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<string | 'all'>('all')

  useEffect(() => {
    if (settings.customizeTab === 'meal') {
      setReorderMode(true)
      void clearCustomizeTab()
    }
  }, [settings.customizeTab])

  const meals = useLiveQuery(() => db.meals.toArray(), [])
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? []
  const nutrients = useLiveQuery(() => db.nutrients.orderBy('order').toArray(), []) ?? []
  const mealCategoriesLive = useLiveQuery(
    () => db.mealCategories.orderBy('order').toArray(),
    [],
  )
  const mealCategories = useMemo(() => mealCategoriesLive ?? [], [mealCategoriesLive])
  const mealLabels = useLiveQuery(() => db.mealLabels.orderBy('order').toArray(), []) ?? []
  const isLoading = meals === undefined
  const selectedMealIds = useSelectionStore((s) => s.selectedMealIds)
  const toggleMeal = useSelectionStore((s) => s.toggleMeal)
  const setSource = useSelectionStore((s) => s.setSource)

  useEffect(() => {
    if (
      categoryFilter !== 'all' &&
      mealCategoriesLive !== undefined &&
      !mealCategoriesLive.some((c) => c.id === categoryFilter)
    ) {
      setCategoryFilter('all')
    }
  }, [categoryFilter, mealCategoriesLive])

  const ingredientsById = useMemo(
    () => new Map(ingredients.map((item) => [item.id, item])),
    [ingredients],
  )
  const nutrientsById = useMemo(
    () => new Map(nutrients.map((item) => [item.id, item])),
    [nutrients],
  )

  const visible = useMemo(() => {
    const list = [...(meals ?? [])]
    list.sort((a, b) => {
      if (!reorderMode) {
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1
        if (a.babyFavorite !== b.babyFavorite) return a.babyFavorite ? -1 : 1
      }
      return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
    })
    const q = query.trim().toLowerCase()
    return list.filter((meal) => {
      if (!reorderMode && !settings.showPausedItems && meal.paused) return false
      if (categoryFilter !== 'all' && meal.mealCategoryId !== categoryFilter) return false
      if (!q) return true
      return (
        meal.name.toLowerCase().includes(q) || meal.description.toLowerCase().includes(q)
      )
    })
  }, [meals, query, reorderMode, categoryFilter, settings.showPausedItems])

  const selectedCount = selectedMealIds.length

  const persistOrder = async (items: Meal[]) => {
    await db.transaction('rw', db.meals, async () => {
      await Promise.all(items.map((item, index) => db.meals.update(item.id, { sortOrder: index })))
    })
  }

  const handleReorder = async (items: Meal[]) => {
    const all = [...(meals ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
    const visibleIds = new Set(items.map((i) => i.id))
    const others = all.filter((i) => !visibleIds.has(i.id))
    await persistOrder([...items, ...others])
  }

  const toggleFavorite = async (meal: Meal) => {
    await db.meals.update(meal.id, { favorite: !meal.favorite })
  }

  const goSchedule = () => {
    setSource('meals')
    void navigate('/schedule')
  }

  const labelsById = useMemo(
    () => new Map(mealLabels.map((label) => [label.id, label])),
    [mealLabels],
  )

  const nutrientsFor = (meal: Meal): Nutrient[] =>
    nutrientsForMeal(meal, ingredientsById, nutrientsById)

  const labelsFor = (meal: Meal) =>
    meal.labelIds
      .map((id) => labelsById.get(id))
      .filter((label): label is NonNullable<typeof label> => Boolean(label))

  return (
    <div className="relative flex min-h-full flex-col pb-24">
      <AppTabHeader
        title="Meal"
        searchQuery={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search meals"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <button
          type="button"
          onClick={() => {
            setEditingMealId(null)
            setFormOpen(true)
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white"
        >
          <Plus className="size-4" />
          Add meal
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
              Manage meal types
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
            <h2 className="text-sm font-bold text-ink">Meal types</h2>
            <span className="text-[11px] text-muted">Drag or use arrows to sort</span>
          </div>
          <MealCategoryManager />
        </div>
      ) : null}

      {mealCategories.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto px-4 pt-3">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={[
              'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold',
              categoryFilter === 'all'
                ? 'bg-primary text-white'
                : 'border border-border bg-surface text-ink',
            ].join(' ')}
          >
            All
          </button>
          {mealCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={[
                'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold',
                categoryFilter === cat.id
                  ? 'bg-primary text-white'
                  : 'border border-border bg-surface text-ink',
              ].join(' ')}
            >
              {cat.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex-1 px-4 py-4">
        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted">Loading meals…</p>
        ) : (
          <>
            {reorderMode ? (
              <SortableGrid
                items={visible}
                className="flex flex-col gap-3"
                onReorder={(items) => void handleReorder(items)}
                renderItem={(meal) => (
                  <MealListItem
                    meal={meal}
                    selected={selectedMealIds.includes(meal.id)}
                    onToggle={() => undefined}
                    showCheckbox={false}
                    showLabels={settings.showMealLabels}
                    labels={labelsFor(meal)}
                    nutrients={nutrientsFor(meal)}
                  />
                )}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {visible.map((meal) => (
                  <MealListItem
                    key={meal.id}
                    meal={meal}
                    selected={selectedMealIds.includes(meal.id)}
                    onToggle={() => toggleMeal(meal.id)}
                    onToggleFavorite={() => void toggleFavorite(meal)}
                    onEditName={() => {
                      setEditingMealId(meal.id)
                      setFormOpen(true)
                    }}
                    showLabels={settings.showMealLabels}
                    labels={labelsFor(meal)}
                    nutrients={nutrientsFor(meal)}
                  />
                ))}
              </div>
            )}

            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">No meals found.</p>
            ) : null}
          </>
        )}
      </div>

      {selectedCount > 0 && !reorderMode ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[4.25rem] z-30 flex justify-center px-4">
          <button
            type="button"
            onClick={goSchedule}
            className="pointer-events-auto w-full max-w-lg rounded-2xl bg-primary px-4 py-3.5 text-center text-base font-semibold text-white shadow-lg shadow-primary/30"
          >
            Add to Planar ({selectedCount})
          </button>
        </div>
      ) : null}

      <CustomMealForm
        open={formOpen}
        mealId={editingMealId}
        onClose={() => {
          setFormOpen(false)
          setEditingMealId(null)
        }}
      />
    </div>
  )
}
