import { describe, expect, it } from 'vitest'
import type { Ingredient, Meal } from '@/db'
import { aggregateIngredients, formatAggregatedQuantities } from './aggregateIngredients'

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
    'ing-carrot',
    {
      id: 'ing-carrot',
      name: 'Carrot',
      categoryId: 'cat-vegetables',
      favorite: false,
      sortOrder: 1,
      paused: false,
      minimized: false,
      nutrientIds: ['nut-vegetables', 'nut-vitamin-a'],
    },
  ],
])

const meals: Meal[] = [
  {
    id: 'm1',
    name: 'A',
    mainIngredientIds: ['ing-chicken'],
    otherIngredients: [{ ingredientId: 'ing-carrot', qty: 30, unit: 'g' }],
    description: '',
    babyFavorite: false,
    favorite: false,
    isCustom: false,
    sortOrder: 0,
    labelIds: [],
    paused: false,
  },
  {
    id: 'm2',
    name: 'B',
    mainIngredientIds: ['ing-chicken'],
    otherIngredients: [{ ingredientId: 'ing-carrot', qty: 20, unit: 'g' }],
    description: '',
    babyFavorite: false,
    favorite: false,
    isCustom: false,
    sortOrder: 1,
    labelIds: [],
    paused: false,
  },
]

describe('aggregateIngredients', () => {
  it('sums mains as portions and others by unit', () => {
    const result = aggregateIngredients(meals, ingredients)
    const chicken = result.find((item) => item.ingredientId === 'ing-chicken')
    const carrot = result.find((item) => item.ingredientId === 'ing-carrot')

    expect(chicken?.quantities).toEqual([{ qty: 2, unit: 'portion' }])
    expect(carrot?.quantities).toEqual([{ qty: 50, unit: 'g' }])
    expect(formatAggregatedQuantities(carrot!.quantities)).toBe('50 g')
  })
})
