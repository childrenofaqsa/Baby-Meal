import { describe, expect, it } from 'vitest'
import type { Meal } from '@/db'
import { matchMealsByMainIngredients } from './matchMeals'

function meal(partial: Partial<Meal> & Pick<Meal, 'id' | 'name' | 'mainIngredientIds'>): Meal {
  return {
    otherIngredients: [],
    description: '',
    babyFavorite: false,
    favorite: false,
    isCustom: false,
    sortOrder: 0,
    labelIds: [],
    paused: false,
    ...partial,
  }
}

describe('matchMealsByMainIngredients', () => {
  const meals = [
    meal({ id: 'a', name: 'Chicken Rice', mainIngredientIds: ['chicken', 'rice'] }),
    meal({ id: 'b', name: 'Egg Toast', mainIngredientIds: ['egg', 'bread'] }),
    meal({ id: 'c', name: 'Fish Rice', mainIngredientIds: ['fish', 'rice'] }),
    meal({ id: 'd', name: 'Carrot Puree', mainIngredientIds: ['carrot'] }),
  ]

  it('returns empty when nothing selected', () => {
    expect(matchMealsByMainIngredients(meals, [])).toEqual([])
  })

  it('matches only by main ingredients and ranks by overlap', () => {
    const result = matchMealsByMainIngredients(meals, ['chicken', 'rice'])
    expect(result.map((m) => m.id)).toEqual(['a', 'c'])
  })

  it('ignores other-ingredient-only overlap', () => {
    const withOther = meal({
      id: 'e',
      name: 'Hidden Chicken',
      mainIngredientIds: ['potato'],
      otherIngredients: [{ ingredientId: 'chicken', qty: 10, unit: 'g' }],
    })
    const result = matchMealsByMainIngredients([...meals, withOther], ['chicken'])
    expect(result.map((m) => m.id)).toEqual(['a'])
  })
})
