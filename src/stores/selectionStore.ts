import { create } from 'zustand'

export type SelectionSource = 'ingredients' | 'meals' | null

interface SelectionState {
  selectedIngredientIds: string[]
  selectedMealIds: string[]
  source: SelectionSource
  toggleIngredient: (id: string) => void
  clearIngredients: () => void
  setSelectedIngredientIds: (ids: string[]) => void
  toggleMeal: (id: string) => void
  setSelectedMealIds: (ids: string[]) => void
  clearMeals: () => void
  setSource: (source: SelectionSource) => void
  resetSelection: () => void
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  selectedIngredientIds: [],
  selectedMealIds: [],
  source: null,

  toggleIngredient: (id) => {
    const current = get().selectedIngredientIds
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    set({ selectedIngredientIds: next })
  },

  clearIngredients: () => set({ selectedIngredientIds: [] }),

  setSelectedIngredientIds: (ids) => set({ selectedIngredientIds: ids }),

  toggleMeal: (id) => {
    const current = get().selectedMealIds
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    set({ selectedMealIds: next })
  },

  setSelectedMealIds: (ids) => set({ selectedMealIds: ids }),

  clearMeals: () => set({ selectedMealIds: [] }),

  setSource: (source) => set({ source }),

  resetSelection: () =>
    set({
      selectedIngredientIds: [],
      selectedMealIds: [],
      source: null,
    }),
}))
