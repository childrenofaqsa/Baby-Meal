import { describe, expect, it } from 'vitest'
import type { Ingredient, Meal, Nutrient } from '@/db'
import { mealIngredientIds, nutrientsForMeal } from './mealNutrients'

const nutrients = new Map<string, Nutrient>([
  ['nut-protein', { id: 'nut-protein', name: 'Protein', order: 0 }],
  ['nut-fiber', { id: 'nut-fiber', name: 'Fiber', order: 6 }],
  ['nut-vitamin-c', { id: 'nut-vitamin-c', name: 'Vitamin C', order: 15 }],
])

const ingredients = new Map<string, Pick<Ingredient, 'nutrientIds'>>([
  ['ing-chicken', { nutrientIds: ['nut-protein'] }],
  ['ing-carrot', { nutrientIds: ['nut-fiber', 'nut-vitamin-c', 'nut-protein'] }],
  ['ing-oil', { nutrientIds: [] }],
])

const meal: Pick<Meal, 'mainIngredientIds' | 'otherIngredients'> = {
  mainIngredientIds: ['ing-chicken', 'ing-chicken'],
  otherIngredients: [
    { ingredientId: 'ing-carrot', qty: 30, unit: 'g' },
    { ingredientId: 'ing-oil', qty: 1, unit: 'tsp' },
  ],
}

describe('mealIngredientIds', () => {
  it('unions mains and others without duplicates', () => {
    expect(mealIngredientIds(meal)).toEqual(['ing-chicken', 'ing-carrot', 'ing-oil'])
  })
})

describe('nutrientsForMeal', () => {
  it('aggregates ingredient nutrient tags as a sorted union', () => {
    const result = nutrientsForMeal(meal, ingredients, nutrients)
    expect(result.map((n) => n.id)).toEqual(['nut-protein', 'nut-fiber', 'nut-vitamin-c'])
  })

  it('skips missing ingredients', () => {
    const sparse: typeof meal = {
      mainIngredientIds: ['missing', 'ing-chicken'],
      otherIngredients: [],
    }
    expect(nutrientsForMeal(sparse, ingredients, nutrients).map((n) => n.id)).toEqual([
      'nut-protein',
    ])
  })
})
