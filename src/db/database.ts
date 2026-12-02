import Dexie, { type EntityTable } from 'dexie'
import type {
  BabyProfile,
  CareHabit,
  CareLog,
  Category,
  FeedingEntry,
  Ingredient,
  LogEntry,
  Meal,
  MealCategory,
  MealLabel,
  PlanEntry,
  Slot,
  Supplement,
} from './schema'
import { SCHEMA_VERSION } from './schema'
import { SEED_IMAGE_VERSION, refreshSeedImages, seedDatabase } from './seed'

export class BabyMealDB extends Dexie {
  categories!: EntityTable<Category, 'id'>
  ingredients!: EntityTable<Ingredient, 'id'>
  meals!: EntityTable<Meal, 'id'>
  mealCategories!: EntityTable<MealCategory, 'id'>
  mealLabels!: EntityTable<MealLabel, 'id'>
  slots!: EntityTable<Slot, 'id'>
  planEntries!: EntityTable<PlanEntry, 'id'>
  feedingEntries!: EntityTable<FeedingEntry, 'id'>
  supplements!: EntityTable<Supplement, 'id'>
  careHabits!: EntityTable<CareHabit, 'id'>
  careLogs!: EntityTable<CareLog, 'id'>
  logs!: EntityTable<LogEntry, 'id'>
  baby!: EntityTable<BabyProfile, 'id'>
  meta!: EntityTable<{ key: string; value: string }, 'key'>

  constructor() {
    super('baby-meal-db')

    this.version(1).stores({
      categories: 'id, order, name',
      ingredients: 'id, categoryId, name, favorite, sortOrder',
      meals: 'id, name, favorite, babyFavorite, isCustom, sortOrder',
      slots: 'id, order, name',
      planEntries: 'id, date, slotId, mealId, status, serveAt',
      logs: 'id, type, at',
      baby: 'id',
      meta: 'key',
    })

    this.version(2)
      .stores({
        categories: 'id, order, name',
        ingredients: 'id, categoryId, name, favorite, sortOrder, paused',
        meals: 'id, name, favorite, babyFavorite, isCustom, sortOrder, mealCategoryId',
        mealCategories: 'id, order, name',
        mealLabels: 'id, order, name',
        slots: 'id, order, name',
        planEntries: 'id, date, slotId, mealId, status, serveAt, combinedFeedingId',
        feedingEntries: 'id, date, serveAt, status',
        supplements: 'id, sortOrder, name, paused',
        careHabits: 'id, sortOrder, name',
        careLogs: 'id, kind, itemId, date',
        logs: 'id, type, at',
        baby: 'id',
        meta: 'key',
      })
      .upgrade(async (tx) => {
        const ingredients = tx.table('ingredients')
        await ingredients.toCollection().modify((row: Record<string, unknown>) => {
          if (row.paused === undefined) row.paused = false
          if (row.minimized === undefined) row.minimized = false
        })
        const meals = tx.table('meals')
        await meals.toCollection().modify((row: Record<string, unknown>) => {
          if (!Array.isArray(row.labelIds)) row.labelIds = []
        })
      })

    this.version(SCHEMA_VERSION)
      .stores({
        categories: 'id, order, name',
        ingredients: 'id, categoryId, name, favorite, sortOrder, paused',
        meals: 'id, name, favorite, babyFavorite, isCustom, sortOrder, mealCategoryId',
        mealCategories: 'id, order, name',
        mealLabels: 'id, order, name',
        slots: 'id, order, name',
        planEntries: 'id, date, slotId, mealId, status, serveAt, combinedFeedingId',
        feedingEntries: 'id, date, serveAt, status',
        supplements: 'id, sortOrder, name, paused',
        careHabits: 'id, sortOrder, name',
        careLogs: 'id, kind, itemId, date',
        logs: 'id, type, at',
        baby: 'id',
        meta: 'key',
      })
      .upgrade(async (tx) => {
        const backfillWeekDays = (row: Record<string, unknown>) => {
          if (!Array.isArray(row.weekDays)) row.weekDays = []
        }
        await tx.table('supplements').toCollection().modify(backfillWeekDays)
        await tx.table('careHabits').toCollection().modify(backfillWeekDays)
      })
  }
}

export const db = new BabyMealDB()

let initPromise: Promise<void> | null = null

export async function initDb(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.open()
      const seeded = await db.meta.get('seeded')
      if (!seeded) {
        await seedDatabase(db)
        await db.meta.put({ key: 'seeded', value: '1' })
        await db.meta.put({ key: 'seed-image-version', value: SEED_IMAGE_VERSION })
        return
      }

      const imageVersion = await db.meta.get('seed-image-version')
      if (imageVersion?.value !== SEED_IMAGE_VERSION) {
        await refreshSeedImages(db)
        await db.meta.put({ key: 'seed-image-version', value: SEED_IMAGE_VERSION })
      }
    })()
  }
  return initPromise
}
