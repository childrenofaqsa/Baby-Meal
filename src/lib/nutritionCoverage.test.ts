import { describe, expect, it } from 'vitest'
import type { Category, Ingredient, Meal, PlanEntry } from '@/db'
import { nutritionCoverage } from './nutritionCoverage'

const categories: Category[] = [
  { id: 'cat-protein', name: 'Protein', order: 0 },
  { id: 'cat-carbs', name: 'Carbohydrates', order: 1 },
  { id: 'cat-fruits', name: 'Fruits', order: 2 },
]

const ingredients = new Map<string, Ingredient>([
  [
    'ing-chicken',
    {
      id: 'ing-chicken',
      name: 'Chicken',
      categoryId: 'cat-protein',
      favorite: false,
      sortOrder: 0,
      paused: false,
      minimized: false,
      nutrientIds: ['nut-protein'],
    },
  ],
  [
    'ing-rice',
    {
      id: 'ing-rice',
      name: 'Rice',
      categoryId: 'cat-carbs',
      favorite: false,
      sortOrder: 1,
      paused: false,
      minimized: false,
      nutrientIds: ['nut-carbohydrates'],
    },
  ],
])

const meals = new Map<string, Meal>([
  [
    'meal-1',
    {
      id: 'meal-1',
      name: 'Chicken Rice',
      mainIngredientIds: ['ing-chicken', 'ing-rice'],
      otherIngredients: [],
      description: '',
      babyFavorite: false,
      favorite: false,
      isCustom: false,
      sortOrder: 0,
      labelIds: [],
      paused: false,
    },
  ],
])

describe('nutritionCoverage', () => {
  it('marks categories from non-discarded meals', () => {
    const entries: PlanEntry[] = [
      {
        id: 'e1',
        date: '2026-12-01',
        slotId: 'slot-lunch',
        mealId: 'meal-1',
        serveAt: '2026-12-01T13:00:00.000Z',
        status: 'will_make',
        remark: '',
      },
    ]

    const result = nutritionCoverage(entries, meals, ingredients, categories)
    expect(result.find((c) => c.categoryId === 'cat-protein')?.covered).toBe(true)
    expect(result.find((c) => c.categoryId === 'cat-carbs')?.covered).toBe(true)
    expect(result.find((c) => c.categoryId === 'cat-fruits')?.covered).toBe(false)
  })

  it('ignores discarded meals', () => {
    const entries: PlanEntry[] = [
      {
        id: 'e1',
        date: '2026-12-01',
        slotId: 'slot-lunch',
        mealId: 'meal-1',
        serveAt: '2026-12-01T13:00:00.000Z',
        status: 'discarded',
        remark: '',
      },
    ]

    const result = nutritionCoverage(entries, meals, ingredients, categories)
    expect(result.every((c) => !c.covered)).toBe(true)
  })

  it('eatenOnly counts only fed meals', () => {
    const entries: PlanEntry[] = [
      {
        id: 'e1',
        date: '2026-12-01',
        slotId: 'slot-lunch',
        mealId: 'meal-1',
        serveAt: '2026-12-01T13:00:00.000Z',
        status: 'cooked',
        remark: '',
      },
    ]

    const pending = nutritionCoverage(entries, meals, ingredients, categories, {
      eatenOnly: true,
    })
    expect(pending.every((c) => !c.covered)).toBe(true)

    entries[0].status = 'fed'
    const eaten = nutritionCoverage(entries, meals, ingredients, categories, {
      eatenOnly: true,
    })
    expect(eaten.find((c) => c.categoryId === 'cat-protein')?.covered).toBe(true)
  })
})
