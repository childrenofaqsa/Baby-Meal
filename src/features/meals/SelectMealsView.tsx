import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { db } from '@/db'
import { matchMealsByMainIngredients } from '@/lib/matchMeals'
import { useSelectionStore } from '@/stores/selectionStore'
import { MealListItem } from './MealListItem'

export function SelectMealsView() {
  const navigate = useNavigate()
  const selectedIngredientIds = useSelectionStore((s) => s.selectedIngredientIds)
  const selectedMealIds = useSelectionStore((s) => s.selectedMealIds)
  const toggleMeal = useSelectionStore((s) => s.toggleMeal)
  const setSource = useSelectionStore((s) => s.setSource)

  const meals = useLiveQuery(() => db.meals.toArray(), [])

  const matched = useMemo(
    () => matchMealsByMainIngredients(meals ?? [], selectedIngredientIds),
    [meals, selectedIngredientIds],
  )

  const selectedCount = selectedMealIds.length

  const goSchedule = () => {
    setSource('ingredients')
    void navigate('/schedule')
  }

  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col bg-lilac-soft">
      <header className="sticky top-0 z-30 bg-primary text-white">
        <div className="flex items-center gap-2 px-2 py-3">
          <button
            type="button"
            onClick={() => void navigate(-1)}
            className="rounded-full p-2 hover:bg-white/10"
            aria-label="Back"
          >
            <ChevronLeft className="size-6" />
          </button>
          <h1 className="flex-1 pr-10 text-center text-xl font-bold">Select Meals</h1>
        </div>
      </header>

      <div className="flex-1 space-y-3 px-4 py-4 pb-28">
        {matched.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">
            No meals match the selected main ingredients.
          </p>
        ) : (
          matched.map((meal) => (
            <MealListItem
              key={meal.id}
              meal={meal}
              selected={selectedMealIds.includes(meal.id)}
              onToggle={() => toggleMeal(meal.id)}
            />
          ))
        )}
      </div>

      {selectedCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center">
          <button
            type="button"
            onClick={goSchedule}
            className="w-full max-w-lg bg-primary px-4 py-4 text-center text-base font-semibold text-white"
          >
            Add to Planar ({selectedCount})
          </button>
        </div>
      ) : null}
    </div>
  )
}
