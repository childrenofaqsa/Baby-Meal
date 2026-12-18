import { z } from 'zod'
import { db, type BabyMealDB } from './database'
import { SCHEMA_VERSION } from './schema'

export const BACKUP_APP_ID = 'baby-meal'

export const LAST_BACKUP_AT_META_KEY = 'last-backup-at'
export const AUTO_BACKUP_ENABLED_META_KEY = 'auto-backup-enabled'
export const AUTO_BACKUP_INTERVAL_HOURS_META_KEY = 'auto-backup-interval-hours'

/** Default automatic backup cadence. */
export const DEFAULT_AUTO_BACKUP_INTERVAL_HOURS = 24

const dataUrlSchema = z.string().regex(/^data:[^;]+;base64,/)

/** Keep unknown keys so peer schema additions survive export/import. */
const looseObject = <T extends z.ZodRawShape>(shape: T) => z.object(shape).loose()

const categorySchema = looseObject({
  id: z.string(),
  name: z.string(),
  order: z.number(),
})

const nutrientSchema = looseObject({
  id: z.string(),
  name: z.string(),
  order: z.number(),
})

const ingredientSchema = looseObject({
  id: z.string(),
  name: z.string(),
  categoryId: z.string(),
  imageUrl: z.string().optional(),
  imageBlob: dataUrlSchema.optional(),
  favorite: z.boolean(),
  sortOrder: z.number(),
  paused: z.boolean().default(false),
  minimized: z.boolean().default(false),
  nutrientIds: z.array(z.string()).default([]),
})

const otherIngredientSchema = looseObject({
  ingredientId: z.string(),
  qty: z.number(),
  unit: z.string(),
})

const mealSchema = looseObject({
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
  paused: z.boolean().default(false),
})

const mealCategorySchema = looseObject({
  id: z.string(),
  name: z.string(),
  order: z.number(),
})

const mealLabelSchema = looseObject({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  order: z.number(),
})

const slotSchema = looseObject({
  id: z.string(),
  name: z.string(),
  defaultTime: z.string(),
  order: z.number(),
})

const planEntrySchema = looseObject({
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

const feedingEntrySchema = looseObject({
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

const mealTimeStatusSchema = z.enum(['being_fed', 'feeding_completed', 'discarded'])

const mealTimeStatusHistoryEntrySchema = looseObject({
  status: mealTimeStatusSchema,
  at: z.string(),
})

const mealTimeLogSchema = looseObject({
  id: z.string(),
  date: z.string(),
  slotId: z.string(),
  status: mealTimeStatusSchema.nullable(),
  statusTimes: z.record(z.string(), z.string()).default({}),
  statusHistory: z.array(mealTimeStatusHistoryEntrySchema).default([]),
  photos: z.array(dataUrlSchema).default([]),
  note: z.string().default(''),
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

const supplementSchema = looseObject({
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

const careHabitSchema = looseObject({
  id: z.string(),
  name: z.string(),
  time: z.string().default('08:00'),
  icon: z.string(),
  imageBlob: dataUrlSchema.optional(),
  sortOrder: z.number(),
  recurrence: z.enum(['daily', 'weekdays', 'weekly']),
  weekDays: z.array(weekDaySchema).default([]),
})

const careLogSchema = looseObject({
  id: z.string(),
  kind: z.enum(['supplement', 'habit']),
  itemId: z.string(),
  date: z.string(),
  done: z.boolean(),
  at: z.string().optional(),
})

const logSchema = looseObject({
  id: z.string(),
  type: z.enum(['wake', 'sleep', 'pee', 'potty', 'height', 'weight', 'illness', 'custom']),
  value: z.number().optional(),
  unit: z.string().optional(),
  at: z.string(),
  description: z.string(),
})

const babySchema = looseObject({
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

const metaSchema = looseObject({
  key: z.string(),
  value: z.string(),
})

const knownTableSchemas = {
  categories: z.array(categorySchema).default([]),
  nutrients: z.array(nutrientSchema).default([]),
  ingredients: z.array(ingredientSchema).default([]),
  meals: z.array(mealSchema).default([]),
  mealCategories: z.array(mealCategorySchema).default([]),
  mealLabels: z.array(mealLabelSchema).default([]),
  slots: z.array(slotSchema).default([]),
  planEntries: z.array(planEntrySchema).default([]),
  feedingEntries: z.array(feedingEntrySchema).default([]),
  mealTimeLogs: z.array(mealTimeLogSchema).default([]),
  supplements: z.array(supplementSchema).default([]),
  careHabits: z.array(careHabitSchema).default([]),
  careLogs: z.array(careLogSchema).default([]),
  logs: z.array(logSchema).default([]),
  baby: z.array(babySchema).default([]),
  meta: z.array(metaSchema).default([]),
} as const

export const backupPayloadSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  /** `.loose()` keeps unknown tables/fields from peer schema additions. */
  tables: z.object(knownTableSchemas).loose(),
})
export type BackupPayload = z.infer<typeof backupPayloadSchema>

/** Known Blob field names per table (extras discovered at export time). */
const BLOB_KEYS_BY_TABLE: Record<string, string[]> = {
  ingredients: ['imageBlob'],
  meals: ['imageBlob'],
  planEntries: ['beforePhoto', 'afterPhoto'],
  feedingEntries: ['beforePhoto', 'afterPhoto'],
  mealTimeLogs: ['photos'],
  supplements: ['imageBlob'],
  careHabits: ['imageBlob'],
  baby: ['photoBlob'],
}

const BLOB_KEY_HINT = /blob|photo|image|avatar|thumb/i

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

function blobKeysForTable(tableName: string, sample?: Record<string, unknown>): string[] {
  const known = new Set(BLOB_KEYS_BY_TABLE[tableName] ?? [])
  if (sample) {
    for (const [key, value] of Object.entries(sample)) {
      if (value instanceof Blob || (typeof value === 'string' && value.startsWith('data:'))) {
        if (BLOB_KEY_HINT.test(key) || value instanceof Blob) known.add(key)
      } else if (Array.isArray(value)) {
        const hasBlob = value.some((item) => item instanceof Blob)
        const hasDataUrl = value.some(
          (item) => typeof item === 'string' && item.startsWith('data:'),
        )
        if (hasBlob || (hasDataUrl && BLOB_KEY_HINT.test(key))) known.add(key)
      }
    }
  }
  return [...known]
}

async function serializeBlobArray(items: unknown[]): Promise<string[]> {
  const result: string[] = []
  for (const item of items) {
    if (item instanceof Blob) {
      result.push(await blobToDataUrl(item))
    } else if (typeof item === 'string' && item.startsWith('data:')) {
      result.push(item)
    }
  }
  return result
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
    } else if (Array.isArray(value)) {
      out[key] = await serializeBlobArray(value)
    } else if (!(typeof value === 'string' && value.startsWith('data:'))) {
      delete out[key]
    }
  }
  // Convert any remaining Blob or Blob[] values (unknown fields from peer agents).
  for (const [key, value] of Object.entries(out)) {
    if (value instanceof Blob) {
      out[key] = await blobToDataUrl(value)
    } else if (Array.isArray(value) && value.some((item) => item instanceof Blob)) {
      out[key] = await serializeBlobArray(value)
    }
  }
  return out
}

function hydrateRecord<T extends object>(record: T, blobKeys: string[]): T {
  const out: Record<string, unknown> = { ...(record as Record<string, unknown>) }
  const keys = new Set(blobKeys)
  for (const [key, value] of Object.entries(out)) {
    if (typeof value === 'string' && value.startsWith('data:') && (keys.has(key) || BLOB_KEY_HINT.test(key))) {
      out[key] = dataUrlToBlob(value)
      keys.add(key)
    } else if (
      Array.isArray(value) &&
      (keys.has(key) ||
        (BLOB_KEY_HINT.test(key) &&
          value.some((item) => typeof item === 'string' && item.startsWith('data:'))))
    ) {
      out[key] = value
        .filter((item): item is string => typeof item === 'string' && item.startsWith('data:'))
        .map(dataUrlToBlob)
      keys.add(key)
    } else if (keys.has(key) && !(typeof value === 'string' && value.startsWith('data:'))) {
      delete out[key]
    }
  }
  return out as T
}

function listUserTables(database: BabyMealDB) {
  return database.tables.filter((table) => table.name !== '_mutations')
}

/** Build a JSON-serializable backup of every Dexie table (Blobs → data URLs). */
export async function buildBackup(database: BabyMealDB = db): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {}

  for (const table of listUserTables(database)) {
    const rows = await table.toArray()
    const sample = rows[0] as Record<string, unknown> | undefined
    const blobKeys = blobKeysForTable(table.name, sample)
    tables[table.name] = await Promise.all(
      rows.map((row) => serializeRecord(row as object, blobKeys)),
    )
  }

  return backupPayloadSchema.parse({
    app: BACKUP_APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  })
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

export async function markBackupCompleted(
  database: BabyMealDB = db,
  at = new Date().toISOString(),
): Promise<void> {
  await database.meta.put({ key: LAST_BACKUP_AT_META_KEY, value: at })
}

export async function getLastBackupAt(database: BabyMealDB = db): Promise<string | null> {
  const row = await database.meta.get(LAST_BACKUP_AT_META_KEY)
  return row?.value ?? null
}

export async function isAutoBackupEnabled(database: BabyMealDB = db): Promise<boolean> {
  const row = await database.meta.get(AUTO_BACKUP_ENABLED_META_KEY)
  if (!row) return true
  return row.value !== '0'
}

export async function setAutoBackupEnabled(
  enabled: boolean,
  database: BabyMealDB = db,
): Promise<void> {
  await database.meta.put({
    key: AUTO_BACKUP_ENABLED_META_KEY,
    value: enabled ? '1' : '0',
  })
}

export async function getAutoBackupIntervalHours(
  database: BabyMealDB = db,
): Promise<number> {
  const row = await database.meta.get(AUTO_BACKUP_INTERVAL_HOURS_META_KEY)
  const n = row ? Number(row.value) : DEFAULT_AUTO_BACKUP_INTERVAL_HOURS
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_AUTO_BACKUP_INTERVAL_HOURS
}

export async function setAutoBackupIntervalHours(
  hours: number,
  database: BabyMealDB = db,
): Promise<void> {
  const safe = Number.isFinite(hours) && hours > 0 ? hours : DEFAULT_AUTO_BACKUP_INTERVAL_HOURS
  await database.meta.put({
    key: AUTO_BACKUP_INTERVAL_HOURS_META_KEY,
    value: String(safe),
  })
}

/** Replace tables present in the backup that also exist on this DB. */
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

  const tableEntries = Object.entries(payload.tables).filter(
    (entry): entry is [string, unknown[]] => Array.isArray(entry[1]),
  )

  const writableTables = listUserTables(database)
  const writableNames = new Set(writableTables.map((t) => t.name))
  const toRestore = tableEntries.filter(([name]) => writableNames.has(name))

  await database.transaction('rw', writableTables, async () => {
    await Promise.all(writableTables.map((table) => table.clear()))

    await Promise.all(
      toRestore.map(async ([name, rows]) => {
        const table = database.table(name)
        const sample = rows[0] as Record<string, unknown> | undefined
        const blobKeys = blobKeysForTable(name, sample)
        const hydrated = rows.map((row) => hydrateRecord(row as object, blobKeys))
        if (hydrated.length > 0) {
          await table.bulkPut(hydrated as never[])
        }
      }),
    )
  })

  return { restored: true }
}

function backupFilename(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `baby-meal-backup-${y}-${m}-${d}.json`
}

export function backupPayloadToJson(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2)
}

/** Export current DB and trigger a browser download. */
export async function downloadBackup(database: BabyMealDB = db): Promise<void> {
  const payload = await buildBackup(database)
  const blob = new Blob([backupPayloadToJson(payload)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = backupFilename()
  anchor.click()
  URL.revokeObjectURL(url)
  await markBackupCompleted(database, payload.exportedAt)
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

/** Write backup JSON into a user-linked directory (File System Access API). */
export async function writeBackupToDirectory(
  directory: FileSystemDirectoryHandle,
  payload: BackupPayload,
): Promise<{ latestName: string; datedName: string }> {
  const json = backupPayloadToJson(payload)
  const latestName = 'baby-meal-backup-latest.json'
  const datedName = backupFilename(new Date(payload.exportedAt))

  for (const name of [latestName, datedName]) {
    const fileHandle = await directory.getFileHandle(name, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(json)
    await writable.close()
  }

  return { latestName, datedName }
}
