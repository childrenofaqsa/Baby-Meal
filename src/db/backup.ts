import { z } from 'zod'
import { db, type BabyMealDB } from './database'
import { SCHEMA_VERSION } from './schema'

export const BACKUP_APP_ID = 'baby-meal'

const dataUrlSchema = z.string().regex(/^data:[^;]+;base64,/)

const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number(),
})

const ingredientSchema = z.object({
  id: z.string(),
  name: z.string(),
  categoryId: z.string(),
  imageUrl: z.string().optional(),
  imageBlob: dataUrlSchema.optional(),
  favorite: z.boolean(),
  sortOrder: z.number(),
  paused: z.boolean().default(false),
  minimized: z.boolean().default(false),
})

const otherIngredientSchema = z.object({
  ingredientId: z.string(),
  qty: z.number(),
  unit: z.string(),
})

const mealSchema = z.object({
  id: z.string(),
  name: z.string(),
  mainIngredientIds: z.array(z.string()),
  otherIngredients: z.array(otherIngredientSchema),
  description: z.string(),
  imageUrl: z.string().optional(),
  imageBlob: dataUrlSchema.optional(),
  babyFavorite: z.boolean(),
  favorite: z.boolean(),
  isCustom: z.boolean(),
  sortOrder: z.number(),
  mealCategoryId: z.string().optional(),
  labelIds: z.array(z.string()).default([]),
})

const mealCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number(),
})

const mealLabelSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  order: z.number(),
})

const slotSchema = z.object({
  id: z.string(),
  name: z.string(),
  defaultTime: z.string(),
  order: z.number(),
})

const planEntrySchema = z.object({
  id: z.string(),
  date: z.string(),
  slotId: z.string(),
  mealId: z.string(),
  serveAt: z.string(),
  status: z.enum(['will_make', 'cooking', 'cooked', 'feeding', 'fed', 'discarded']),
  remark: z.string(),
  servedAt: z.string().optional(),
  amount: z.number().optional(),
  unit: z.enum(['g', 'ml']).optional(),
  beforePhoto: dataUrlSchema.optional(),
  afterPhoto: dataUrlSchema.optional(),
  combinedFeedingId: z.string().optional(),
})

const feedingEntrySchema = z.object({
  id: z.string(),
  date: z.string(),
  name: z.string(),
  type: z.string().optional(),
  amount: z.number().optional(),
  unit: z.enum(['g', 'ml']).optional(),
  serveAt: z.string(),
  beforePhoto: dataUrlSchema.optional(),
  afterPhoto: dataUrlSchema.optional(),
  note: z.string(),
  status: z.enum(['ready', 'served', 'discarded']),
  servedAt: z.string().optional(),
  isUnplanned: z.boolean(),
  sourcePlanEntryIds: z.array(z.string()),
})

const weekDaySchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
])

const supplementSchema = z.object({
  id: z.string(),
  name: z.string(),
  amount: z.string(),
  time: z.string(),
  recurrence: z.enum(['daily', 'weekdays', 'weekly']),
  weekDays: z.array(weekDaySchema).default([]),
  icon: z.string(),
  imageBlob: dataUrlSchema.optional(),
  sortOrder: z.number(),
  paused: z.boolean(),
})

const careHabitSchema = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string(),
  imageBlob: dataUrlSchema.optional(),
  sortOrder: z.number(),
  recurrence: z.enum(['daily', 'weekdays', 'weekly']),
  weekDays: z.array(weekDaySchema).default([]),
})

const careLogSchema = z.object({
  id: z.string(),
  kind: z.enum(['supplement', 'habit']),
  itemId: z.string(),
  date: z.string(),
  done: z.boolean(),
  at: z.string().optional(),
})

const logSchema = z.object({
  id: z.string(),
  type: z.enum(['wake', 'sleep', 'pee', 'potty', 'height', 'weight', 'illness', 'custom']),
  value: z.number().optional(),
  unit: z.string().optional(),
  at: z.string(),
  description: z.string(),
})

const babySchema = z.object({
  id: z.string(),
  name: z.string(),
  dateOfBirth: z.string(),
  sex: z.enum(['male', 'female', 'other', '']),
  photoBlob: dataUrlSchema.optional(),
  likes: z.string(),
  dislikes: z.string(),
  allergies: z.string(),
  vaccinationNotes: z.string(),
})

const metaSchema = z.object({
  key: z.string(),
  value: z.string(),
})

export const backupPayloadSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  tables: z.object({
    categories: z.array(categorySchema),
    ingredients: z.array(ingredientSchema),
    meals: z.array(mealSchema),
    mealCategories: z.array(mealCategorySchema).default([]),
    mealLabels: z.array(mealLabelSchema).default([]),
    slots: z.array(slotSchema),
    planEntries: z.array(planEntrySchema),
    feedingEntries: z.array(feedingEntrySchema).default([]),
    supplements: z.array(supplementSchema).default([]),
    careHabits: z.array(careHabitSchema).default([]),
    careLogs: z.array(careLogSchema).default([]),
    logs: z.array(logSchema),
    baby: z.array(babySchema),
    meta: z.array(metaSchema),
  }),
})

export type BackupPayload = z.infer<typeof backupPayloadSchema>

async function blobToDataUrl(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  const base64 = btoa(binary)
  const type = blob.type || 'application/octet-stream'
  return `data:${type};base64,${base64}`
}

function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl)
  if (!match) throw new Error('Invalid data URL')
  const mime = match[1]
  const binary = atob(match[2])
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

async function serializeRecord(
  record: object,
  blobKeys: string[],
): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = { ...(record as Record<string, unknown>) }
  for (const key of blobKeys) {
    const value = out[key]
    if (value instanceof Blob) {
      out[key] = await blobToDataUrl(value)
    } else {
      delete out[key]
    }
  }
  return out
}

function hydrateRecord<T extends object>(record: T, blobKeys: string[]): T {
  const out: Record<string, unknown> = { ...(record as Record<string, unknown>) }
  for (const key of blobKeys) {
    const value = out[key]
    if (typeof value === 'string' && value.startsWith('data:')) {
      out[key] = dataUrlToBlob(value)
    } else {
      delete out[key]
    }
  }
  return out as T
}

/** Build a JSON-serializable backup of every table (Blobs → data URLs). */
export async function buildBackup(database: BabyMealDB = db): Promise<BackupPayload> {
  const [
    categories,
    ingredients,
    meals,
    mealCategories,
    mealLabels,
    slots,
    planEntries,
    feedingEntries,
    supplements,
    careHabits,
    careLogs,
    logs,
    baby,
    meta,
  ] = await Promise.all([
    database.categories.toArray(),
    database.ingredients.toArray(),
    database.meals.toArray(),
    database.mealCategories.toArray(),
    database.mealLabels.toArray(),
    database.slots.toArray(),
    database.planEntries.toArray(),
    database.feedingEntries.toArray(),
    database.supplements.toArray(),
    database.careHabits.toArray(),
    database.careLogs.toArray(),
    database.logs.toArray(),
    database.baby.toArray(),
    database.meta.toArray(),
  ])

  return {
    app: BACKUP_APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
      categories,
      ingredients: await Promise.all(
        ingredients.map((row) => serializeRecord(row, ['imageBlob'])),
      ),
      meals: await Promise.all(meals.map((row) => serializeRecord(row, ['imageBlob']))),
      mealCategories,
      mealLabels,
      slots,
      planEntries: await Promise.all(
        planEntries.map((row) => serializeRecord(row, ['beforePhoto', 'afterPhoto'])),
      ),
      feedingEntries: await Promise.all(
        feedingEntries.map((row) => serializeRecord(row, ['beforePhoto', 'afterPhoto'])),
      ),
      supplements: await Promise.all(
        supplements.map((row) => serializeRecord(row, ['imageBlob'])),
      ),
      careHabits: await Promise.all(
        careHabits.map((row) => serializeRecord(row, ['imageBlob'])),
      ),
      careLogs,
      logs,
      baby: await Promise.all(baby.map((row) => serializeRecord(row, ['photoBlob']))),
      meta,
    },
  } as BackupPayload
}

/** Validate unknown JSON as a backup payload. */
export function parseBackup(data: unknown): BackupPayload {
  return backupPayloadSchema.parse(data)
}

export interface RestoreOptions {
  /** Return false to abort. Defaults to window.confirm when available. */
  confirm?: () => boolean | Promise<boolean>
  database?: BabyMealDB
}

export interface RestoreResult {
  restored: boolean
}

/** Replace all tables from a validated backup in a single transaction. */
export async function restoreBackup(
  payload: BackupPayload,
  options: RestoreOptions = {},
): Promise<RestoreResult> {
  const database = options.database ?? db
  const confirmFn =
    options.confirm ??
    (() =>
      typeof window !== 'undefined'
        ? window.confirm(
            'Restore will replace all Baby Meal Planner data on this device. Continue?',
          )
        : true)

  const ok = await confirmFn()
  if (!ok) return { restored: false }

  const tables = payload.tables
  const ingredients = tables.ingredients.map((row) =>
    hydrateRecord(row, ['imageBlob']),
  )
  const meals = tables.meals.map((row) => hydrateRecord(row, ['imageBlob']))
  const planEntries = tables.planEntries.map((row) =>
    hydrateRecord(row, ['beforePhoto', 'afterPhoto']),
  )
  const feedingEntries = (tables.feedingEntries ?? []).map((row) =>
    hydrateRecord(row, ['beforePhoto', 'afterPhoto']),
  )
  const supplements = (tables.supplements ?? []).map((row) =>
    hydrateRecord(row, ['imageBlob']),
  )
  const careHabits = (tables.careHabits ?? []).map((row) =>
    hydrateRecord(row, ['imageBlob']),
  )
  const baby = tables.baby.map((row) => hydrateRecord(row, ['photoBlob']))

  await database.transaction(
    'rw',
    [
      database.categories,
      database.ingredients,
      database.meals,
      database.mealCategories,
      database.mealLabels,
      database.slots,
      database.planEntries,
      database.feedingEntries,
      database.supplements,
      database.careHabits,
      database.careLogs,
      database.logs,
      database.baby,
      database.meta,
    ],
    async () => {
      await Promise.all([
        database.categories.clear(),
        database.ingredients.clear(),
        database.meals.clear(),
        database.mealCategories.clear(),
        database.mealLabels.clear(),
        database.slots.clear(),
        database.planEntries.clear(),
        database.feedingEntries.clear(),
        database.supplements.clear(),
        database.careHabits.clear(),
        database.careLogs.clear(),
        database.logs.clear(),
        database.baby.clear(),
        database.meta.clear(),
      ])
      await Promise.all([
        database.categories.bulkPut(tables.categories),
        database.ingredients.bulkPut(ingredients as never),
        database.meals.bulkPut(meals as never),
        database.mealCategories.bulkPut(tables.mealCategories ?? []),
        database.mealLabels.bulkPut(tables.mealLabels ?? []),
        database.slots.bulkPut(tables.slots),
        database.planEntries.bulkPut(planEntries as never),
        database.feedingEntries.bulkPut(feedingEntries as never),
        database.supplements.bulkPut(supplements as never),
        database.careHabits.bulkPut(careHabits as never),
        database.careLogs.bulkPut(tables.careLogs ?? []),
        database.logs.bulkPut(tables.logs),
        database.baby.bulkPut(baby as never),
        database.meta.bulkPut(tables.meta),
      ])
    },
  )
  return { restored: true }
}

function backupFilename(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `baby-meal-backup-${y}-${m}-${d}.json`
}

/** Export current DB and trigger a browser download. */
export async function downloadBackup(database: BabyMealDB = db): Promise<void> {
  const payload = await buildBackup(database)
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = backupFilename()
  anchor.click()
  URL.revokeObjectURL(url)
}

/** Read a File, validate, and restore (with confirmation). */
export async function restoreFromFile(
  file: File,
  options: RestoreOptions = {},
): Promise<RestoreResult> {
  const text = await file.text()
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('Backup file is not valid JSON')
  }
  const payload = parseBackup(json)
  return restoreBackup(payload, options)
}
