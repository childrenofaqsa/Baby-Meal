import Dexie, { type EntityTable } from 'dexie'
import type {
  BabyProfile,
  Category,
  Ingredient,
  LogEntry,
  Meal,
  PlanEntry,
  Slot,
} from './schema'
import { SCHEMA_VERSION } from './schema'
import { SEED_IMAGE_VERSION, refreshSeedImages, seedDatabase } from './seed'

export class BabyMealDB extends Dexie {
  categories!: EntityTable<Category, 'id'>
  ingredients!: EntityTable<Ingredient, 'id'>
  meals!: EntityTable<Meal, 'id'>
  slots!: EntityTable<Slot, 'id'>
  planEntries!: EntityTable<PlanEntry, 'id'>
  logs!: EntityTable<LogEntry, 'id'>
  baby!: EntityTable<BabyProfile, 'id'>
  meta!: EntityTable<{ key: string; value: string }, 'key'>

  constructor() {
    super('baby-meal-db')

    this.version(SCHEMA_VERSION).stores({
      categories: 'id, order, name',
      ingredients: 'id, categoryId, name, favorite, sortOrder',
      meals: 'id, name, favorite, babyFavorite, isCustom, sortOrder',
      slots: 'id, order, name',
      planEntries: 'id, date, slotId, mealId, status, serveAt',
      logs: 'id, type, at',
      baby: 'id',
      meta: 'key',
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
