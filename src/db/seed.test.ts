import { describe, expect, it } from 'vitest'
import { SEED_CATEGORIES, SEED_INGREDIENTS, SEED_MEALS, SEED_SLOTS } from './seed'

describe('seed data', () => {
  it('includes expected seed volumes', () => {
    expect(SEED_CATEGORIES).toHaveLength(6)
    expect(SEED_INGREDIENTS.length).toBeGreaterThanOrEqual(40)
    expect(SEED_MEALS.length).toBeGreaterThanOrEqual(25)
    expect(SEED_SLOTS.map((slot) => slot.name)).toEqual([
      'Breakfast',
      'Mid-morning',
      'Lunch',
      'Afternoon Snack',
      'Dinner',
    ])
  })

  it('uses TheMealDB ingredient image URLs', () => {
    for (const ingredient of SEED_INGREDIENTS) {
      expect(ingredient.imageUrl).toMatch(
        /^https:\/\/www\.themealdb\.com\/images\/ingredients\//,
      )
    }
  })

  it('uses TheMealDB meal thumbnail URLs with real filenames', () => {
    for (const meal of SEED_MEALS) {
      expect(meal.imageUrl).toMatch(
        /^https:\/\/www\.themealdb\.com\/images\/media\/meals\/[\w.-]+\.jpg$/,
      )
    }
  })
})
