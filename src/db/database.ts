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
  MealTimeLog,
  Nutrient,
  PlanEntry,
  Slot,
  Supplement,
} from './schema'
import {
  APP_SETTINGS_META_KEY,
  normalizeIngredientsZoom,
  SCHEMA_VERSION,
} from './schema'
import {
  SEED_IMAGE_VERSION,
  SEED_INGREDIENT_NUTRIENTS,
  SEED_NUTRIENTS,
  refreshSeedImages,
  seedDatabase,
} from './seed'

export class BabyMealDB extends Dexie {
  categories!: EntityTable<Category, 'id'>
  nutrients!: EntityTable<Nutrient, 'id'>
  ingredients!: EntityTable<Ingredient, 'id'>
  meals!: EntityTable<Meal, 'id'>
  mealCategories!: EntityTable<MealCategory, 'id'>
  mealLabels!: EntityTable<MealLabel, 'id'>
  slots!: EntityTable<Slot, 'id'>
  planEntries!: EntityTable<PlanEntry, 'id'>
  feedingEntries!: EntityTable<FeedingEntry, 'id'>
  mealTimeLogs!: EntityTable<MealTimeLog, 'id'>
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

    this.version(3)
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

    this.version(4)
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
        await tx
          .table('careHabits')
          .toCollection()
          .modify((row: Record<string, unknown>) => {
            if (typeof row.time !== 'string' || !row.time) row.time = '08:00'
          })
      })

    this.version(5)
      .stores({
        categories: 'id, order, name',
        nutrients: 'id, order, name',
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
        const nutrients = tx.table('nutrients')
        if ((await nutrients.count()) === 0) {
          await nutrients.bulkPut(SEED_NUTRIENTS)
        }

        await tx
          .table('ingredients')
          .toCollection()
          .modify((row: Record<string, unknown>) => {
            if (!Array.isArray(row.nutrientIds)) {
              const seeded = SEED_INGREDIENT_NUTRIENTS[row.id as string]
              row.nutrientIds = seeded ? [...seeded] : []
            }
          })

        const settingsRow = await tx.table('meta').get(APP_SETTINGS_META_KEY)
        if (settingsRow && typeof settingsRow.value === 'string') {
          try {
            const parsed = JSON.parse(settingsRow.value) as Record<string, unknown>
            parsed.ingredientsZoom = normalizeIngredientsZoom(parsed.ingredientsZoom)
            await tx.table('meta').put({
              key: APP_SETTINGS_META_KEY,
              value: JSON.stringify(parsed),
            })
          } catch {
            // ignore corrupt settings
          }
        }
      })

    this.version(6)
      .stores({
        categories: 'id, order, name',
        nutrients: 'id, order, name',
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
        await tx
          .table('meals')
          .toCollection()
          .modify((row: Record<string, unknown>) => {
            if (row.paused === undefined) row.paused = false
          })
      })

    this.version(SCHEMA_VERSION).stores({
      categories: 'id, order, name',
      nutrients: 'id, order, name',
      ingredients: 'id, categoryId, name, favorite, sortOrder, paused',
      meals: 'id, name, favorite, babyFavorite, isCustom, sortOrder, mealCategoryId',
      mealCategories: 'id, order, name',
      mealLabels: 'id, order, name',
      slots: 'id, order, name',
      planEntries: 'id, date, slotId, mealId, status, serveAt, combinedFeedingId',
      feedingEntries: 'id, date, serveAt, status',
      mealTimeLogs: 'id, date, slotId',
      supplements: 'id, sortOrder, name, paused',
      careHabits: 'id, sortOrder, name',
      careLogs: 'id, kind, itemId, date',
      logs: 'id, type, at',
      baby: 'id',
      meta: 'key',
    })
  }
}

export const db = new BabyMealDB()

db.on('versionchange', () => {
  db.close()
  location.reload()
  return false
})

db.on('blocked', () => {
  alert('Close other tabs of this app to finish the update.')
})

/** Deepest one-line message from nested Dexie/DOM errors — never a stack. */
export function dbErrorMessage(err: unknown): string {
  let current: unknown = err
  let message = 'Failed to open database'
  while (current != null && typeof current === 'object') {
    const obj = current as { message?: unknown; inner?: unknown; cause?: unknown }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      message = obj.message.split('\n')[0]!.trim()
    }
    current = obj.inner ?? obj.cause ?? null
  }
  return message
}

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

      // Safety net if nutrients table was empty after an older open path.
      if ((await db.nutrients.count()) === 0) {
        await db.nutrients.bulkPut(SEED_NUTRIENTS)
      }
    })()
  }
  return initPromise
}
