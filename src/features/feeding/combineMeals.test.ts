import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, type Meal, type PlanEntry } from '@/db'
import { nutritionCoverage } from '@/lib/nutritionCoverage'
import {
  combinePlanEntries,
  serveFeedingEntry,
  uncombineFeeding,
  unserveFeedingEntry,
} from './combineMeals'

const mealA: Meal = {
  id: 'meal-a',
  name: 'Chicken',
  mainIngredientIds: ['ing-chicken'],
  otherIngredients: [],
  description: '',
  babyFavorite: false,
  favorite: false,
  isCustom: false,
  sortOrder: 0,
  labelIds: [],
  paused: false,
}

const mealB: Meal = {
  id: 'meal-b',
  name: 'Rice',
  mainIngredientIds: ['ing-rice'],
  otherIngredients: [],
  description: '',
  babyFavorite: false,
  favorite: false,
  isCustom: false,
  sortOrder: 1,
  labelIds: [],
  paused: false,
}

function plan(partial: Partial<PlanEntry> & Pick<PlanEntry, 'id' | 'mealId'>): PlanEntry {
  return {
    date: '2026-12-03',
    slotId: 'slot-lunch',
    serveAt: '2026-12-03T13:00:00.000Z',
    status: 'cooked',
    remark: '',
    ...partial,
  }
}

describe('combineMeals serve / nutrition sync', () => {
  beforeEach(async () => {
    await db.open()
    await db.planEntries.clear()
    await db.feedingEntries.clear()
  })

  afterEach(async () => {
    db.close()
    await indexedDB.deleteDatabase('baby-meal-db')
  })

  it('combine → serve marks source plans fed and eatenOnly nutrition includes them', async () => {
    const a = plan({ id: 'plan-a', mealId: 'meal-a' })
    const b = plan({ id: 'plan-b', mealId: 'meal-b', serveAt: '2026-12-03T13:15:00.000Z' })
    await db.planEntries.bulkPut([a, b])

    const mealsById = new Map([
      [mealA.id, mealA],
      [mealB.id, mealB],
    ])
    const feedingId = await combinePlanEntries([a, b], mealsById)
    expect(feedingId).toBeTruthy()

    const feeding = await db.feedingEntries.get(feedingId!)
    expect(feeding?.sourcePlanEntryIds).toEqual(['plan-a', 'plan-b'])
    expect((await db.planEntries.get('plan-a'))?.status).toBe('cooked')
    expect((await db.planEntries.get('plan-a'))?.combinedFeedingId).toBe(feedingId)

    const ingredientsById = new Map([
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
          nutrientIds: [],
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
          nutrientIds: [],
        },
      ],
    ])
    const categories = [
      { id: 'cat-protein', name: 'Protein', order: 0 },
      { id: 'cat-carbs', name: 'Carbohydrates', order: 1 },
    ]

    const beforeServe = nutritionCoverage(
      await db.planEntries.toArray(),
      mealsById,
      ingredientsById,
      categories,
      { eatenOnly: true },
    )
    expect(beforeServe.every((c) => !c.covered)).toBe(true)

    await serveFeedingEntry(feeding!)

    const servedFeeding = await db.feedingEntries.get(feedingId!)
    expect(servedFeeding?.status).toBe('served')
    expect(servedFeeding?.servedAt).toBeTruthy()

    const sourceA = await db.planEntries.get('plan-a')
    const sourceB = await db.planEntries.get('plan-b')
    expect(sourceA?.status).toBe('fed')
    expect(sourceB?.status).toBe('fed')
    expect(sourceA?.servedAt).toBe(servedFeeding?.servedAt)
    expect(sourceB?.servedAt).toBe(servedFeeding?.servedAt)

    const afterServe = nutritionCoverage(
      await db.planEntries.toArray(),
      mealsById,
      ingredientsById,
      categories,
      { eatenOnly: true },
    )
    expect(afterServe.find((c) => c.categoryId === 'cat-protein')?.covered).toBe(true)
    expect(afterServe.find((c) => c.categoryId === 'cat-carbs')?.covered).toBe(true)

    await unserveFeedingEntry(servedFeeding!)

    const readyFeeding = await db.feedingEntries.get(feedingId!)
    expect(readyFeeding?.status).toBe('ready')
    expect(readyFeeding?.servedAt).toBeUndefined()
    expect((await db.planEntries.get('plan-a'))?.status).toBe('cooked')
    expect((await db.planEntries.get('plan-b'))?.status).toBe('cooked')
    expect((await db.planEntries.get('plan-a'))?.servedAt).toBeUndefined()

    const afterUnserve = nutritionCoverage(
      await db.planEntries.toArray(),
      mealsById,
      ingredientsById,
      categories,
      { eatenOnly: true },
    )
    expect(afterUnserve.every((c) => !c.covered)).toBe(true)
  })

  it('uncombine after serve leaves sources fed without combinedFeedingId', async () => {
    const a = plan({ id: 'plan-a', mealId: 'meal-a' })
    const b = plan({ id: 'plan-b', mealId: 'meal-b' })
    await db.planEntries.bulkPut([a, b])
    const mealsById = new Map([
      [mealA.id, mealA],
      [mealB.id, mealB],
    ])
    const feedingId = (await combinePlanEntries([a, b], mealsById))!
    await serveFeedingEntry((await db.feedingEntries.get(feedingId))!)

    await uncombineFeeding(feedingId)

    expect(await db.feedingEntries.get(feedingId)).toBeUndefined()
    const sourceA = await db.planEntries.get('plan-a')
    const sourceB = await db.planEntries.get('plan-b')
    expect(sourceA?.combinedFeedingId).toBeUndefined()
    expect(sourceB?.combinedFeedingId).toBeUndefined()
    expect(sourceA?.status).toBe('fed')
    expect(sourceB?.status).toBe('fed')
  })

  it('uncombine while ready restores cooked and clears link', async () => {
    const a = plan({ id: 'plan-a', mealId: 'meal-a' })
    const b = plan({ id: 'plan-b', mealId: 'meal-b' })
    await db.planEntries.bulkPut([a, b])
    const mealsById = new Map([
      [mealA.id, mealA],
      [mealB.id, mealB],
    ])
    const feedingId = (await combinePlanEntries([a, b], mealsById))!

    await uncombineFeeding(feedingId)

    expect(await db.feedingEntries.get(feedingId)).toBeUndefined()
    expect((await db.planEntries.get('plan-a'))?.status).toBe('cooked')
    expect((await db.planEntries.get('plan-a'))?.combinedFeedingId).toBeUndefined()
  })
})
