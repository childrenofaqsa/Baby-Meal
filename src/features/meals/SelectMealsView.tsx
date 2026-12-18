import { useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { db } from '@/db'
import { useAppSettings } from '@/lib/appSettings'
import { matchMealsByMainIngredients } from '@/lib/matchMeals'
import { nutrientsForMeal } from '@/lib/mealNutrients'
import { useSelectionStore } from '@/stores/selectionStore'
import { MealListItem } from './MealListItem'

export function SelectMealsView() {
  const navigate = useNavigate()
  const settings = useAppSettings()
  const selectedIngredientIds = useSelectionStore((s) => s.selectedIngredientIds)
  const selectedMealIds = useSelectionStore((s) => s.selectedMealIds)
  const toggleMeal = useSelectionStore((s) => s.toggleMeal)
  const setSource = useSelectionStore((s) => s.setSource)

  const meals = useLiveQuery(() => db.meals.toArray(), [])
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? []
  const nutrients = useLiveQuery(() => db.nutrients.orderBy('order').toArray(), []) ?? []
  const ingredientsById = useMemo(
    () => new Map(ingredients.map((item) => [item.id, item])),
    [ingredients],
  )
  const nutrientsById = useMemo(
    () => new Map(nutrients.map((item) => [item.id, item])),
    [nutrients],
  )

  useEffect(() => {
    if (selectedIngredientIds.length === 0) {
      void navigate('/ingredients', { replace: true })
    }
  }, [selectedIngredientIds.length, navigate])

  const matched = useMemo(
    () => matchMealsByMainIngredients(meals ?? [], selectedIngredientIds),
    [meals, selectedIngredientIds],
  )

  const selectedCount = selectedMealIds.length
  const mealsLoading = meals === undefined

  const goSchedule = () => {
    setSource('ingredients')
    void navigate('/schedule', { replace: true })
  }

  if (selectedIngredientIds.length === 0) {
    return (
      <div className="mx-auto flex min-h-full max-w-lg flex-col bg-lilac-soft">
        <header className="bg-primary px-2 py-3 text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void navigate('/ingredients', { replace: true })}
              className="rounded-full p-2 hover:bg-white/10"
              aria-label="Back"
            >
              <ChevronLeft className="size-6" />
            </button>
            <h1 className="flex-1 pr-10 text-center text-xl font-bold">Select Meals</h1>
          </div>
        </header>
        <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
          <p className="text-sm text-muted">No ingredients selected.</p>
          <Link
            to="/ingredients"
            replace
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            Go to Ingredients
          </Link>
        </div>
      </div>
    )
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
        {mealsLoading ? (
          <p className="py-12 text-center text-sm text-muted">Loading meals…</p>
        ) : matched.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="text-sm text-muted">No meals match the selected main ingredients.</p>
            <Link
              to="/ingredients"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Change ingredients
            </Link>
          </div>
        ) : (
          matched.map((meal) => (
            <MealListItem
              key={meal.id}
              meal={meal}
              selected={selectedMealIds.includes(meal.id)}
              onToggle={() => toggleMeal(meal.id)}
              showLabels={settings.showMealLabels}
              nutrients={nutrientsForMeal(meal, ingredientsById, nutrientsById)}
            />
          ))
        )}
      </div>

      {selectedCount > 0 ? (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center">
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
