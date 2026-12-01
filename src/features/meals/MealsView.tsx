import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { Plus, Search } from 'lucide-react'
import { PageHeader, SortableGrid } from '@/components'
import { db, type Meal } from '@/db'
import { useSelectionStore } from '@/stores/selectionStore'
import { CustomMealForm } from './CustomMealForm'
import { MealListItem } from './MealListItem'

export function MealsView() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [reorderMode, setReorderMode] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  const meals = useLiveQuery(() => db.meals.toArray(), [])
  const isLoading = meals === undefined
  const selectedMealIds = useSelectionStore((s) => s.selectedMealIds)
  const toggleMeal = useSelectionStore((s) => s.toggleMeal)
  const setSource = useSelectionStore((s) => s.setSource)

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
    if (!q) return list
    return list.filter(
      (meal) =>
        meal.name.toLowerCase().includes(q) ||
        meal.description.toLowerCase().includes(q),
    )
  }, [meals, query, reorderMode])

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

  return (
    <div className="relative flex min-h-full flex-col pb-24">
      <PageHeader
        title="Meal"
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
              onClick={() => setFormOpen(true)}
              className="rounded-full bg-white/15 p-2 text-white"
              aria-label="Add custom meal"
            >
              <Plus className="size-5" />
            </button>
          </div>
        }
      />

      <div className="px-4 pt-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search meals"
            className="w-full rounded-2xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary"
          />
        </label>
      </div>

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

      <CustomMealForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  )
}
