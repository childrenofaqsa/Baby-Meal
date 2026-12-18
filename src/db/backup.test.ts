import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BabyMealDB } from './database'
import {
  BACKUP_APP_ID,
  buildBackup,
  parseBackup,
  restoreBackup,
} from './backup'
import { SCHEMA_VERSION } from './schema'
import { SEED_BABY, SEED_CATEGORIES, SEED_SLOTS } from './seed'

async function blobBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer())
}

describe('backup round-trip', () => {
  let database: BabyMealDB

  beforeEach(async () => {
    database = new BabyMealDB()
    await database.open()
    await database.transaction(
      'rw',
      [
        database.categories,
        database.ingredients,
        database.meals,
        database.slots,
        database.planEntries,
        database.logs,
        database.baby,
        database.meta,
      ],
      async () => {
        await database.categories.bulkPut(SEED_CATEGORIES)
        await database.slots.bulkPut(SEED_SLOTS)
        await database.baby.put({
          ...SEED_BABY,
          photoBlob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/webp' }),
        })
        await database.ingredients.put({
          id: 'ing-test',
          name: 'Test Chicken',
          categoryId: 'cat-protein',
          favorite: true,
          sortOrder: 0,
          paused: false,
          minimized: false,
          nutrientIds: ['nut-protein'],
          imageBlob: new Blob([new Uint8Array([9, 8, 7])], { type: 'image/png' }),
        })
        await database.meals.put({
          id: 'meal-test',
          name: 'Test Meal',
          mainIngredientIds: ['ing-test'],
          otherIngredients: [],
          description: 'desc',
          babyFavorite: false,
          favorite: true,
          isCustom: true,
          sortOrder: 0,
          labelIds: [],
          paused: false,
          imageBlob: new Blob([new Uint8Array([5, 5])], { type: 'image/webp' }),
        })
        await database.planEntries.put({
          id: 'plan-1',
          date: '2026-11-29',
          slotId: 'slot-dinner',
          mealId: 'meal-test',
          serveAt: '2026-11-29T19:00:00.000Z',
          status: 'fed',
          remark: '',
          amount: 120,
          unit: 'g',
          beforePhoto: new Blob([new Uint8Array([11])], { type: 'image/jpeg' }),
          afterPhoto: new Blob([new Uint8Array([12, 13])], { type: 'image/jpeg' }),
        })
        await database.logs.put({
          id: 'log-1',
          type: 'weight',
          value: 10.2,
          unit: 'kg',
          at: '2026-11-29T08:00:00.000Z',
          description: 'Morning weigh-in',
        })
        await database.meta.put({ key: 'seeded', value: '1' })
      },
    )
  })

  afterEach(async () => {
    database.close()
    await indexedDB.deleteDatabase('baby-meal-db')
  })

  it('exports schema envelope and restores identical data including blobs', async () => {
    const payload = await buildBackup(database)

    expect(payload.app).toBe(BACKUP_APP_ID)
    expect(payload.schemaVersion).toBe(SCHEMA_VERSION)
    expect(payload.tables.ingredients[0]?.imageBlob).toMatch(/^data:image\/png;base64,/)
    expect(payload.tables.planEntries[0]?.beforePhoto).toMatch(/^data:image\/jpeg;base64,/)

    const validated = parseBackup(JSON.parse(JSON.stringify(payload)))

    await database.transaction(
      'rw',
      [
        database.categories,
        database.ingredients,
        database.meals,
        database.slots,
        database.planEntries,
        database.logs,
        database.baby,
        database.meta,
      ],
      async () => {
        await Promise.all([
          database.categories.clear(),
          database.ingredients.clear(),
          database.meals.clear(),
          database.slots.clear(),
          database.planEntries.clear(),
          database.logs.clear(),
          database.baby.clear(),
          database.meta.clear(),
        ])
      },
    )

    expect(await database.ingredients.count()).toBe(0)

    const restored = await restoreBackup(validated, { database, confirm: () => true })
    expect(restored).toEqual({ restored: true })

    expect(await database.categories.count()).toBe(SEED_CATEGORIES.length)
    expect(await database.slots.count()).toBe(SEED_SLOTS.length)

    const ingredient = await database.ingredients.get('ing-test')
    expect(ingredient?.name).toBe('Test Chicken')
    expect(ingredient?.imageBlob).toBeInstanceOf(Blob)
    expect(await blobBytes(ingredient!.imageBlob!)).toEqual(new Uint8Array([9, 8, 7]))

    const meal = await database.meals.get('meal-test')
    expect(await blobBytes(meal!.imageBlob!)).toEqual(new Uint8Array([5, 5]))

    const plan = await database.planEntries.get('plan-1')
    expect(plan?.amount).toBe(120)
    expect(await blobBytes(plan!.beforePhoto!)).toEqual(new Uint8Array([11]))
    expect(await blobBytes(plan!.afterPhoto!)).toEqual(new Uint8Array([12, 13]))

    const baby = await database.baby.get('baby-default')
    expect(baby?.name).toBe('Rafi')
    expect(await blobBytes(baby!.photoBlob!)).toEqual(new Uint8Array([1, 2, 3, 4]))

    const log = await database.logs.get('log-1')
    expect(log?.value).toBe(10.2)

    const meta = await database.meta.get('seeded')
    expect(meta?.value).toBe('1')
  })

  it('aborts restore when confirm returns false', async () => {
    const payload = await buildBackup(database)
    const result = await restoreBackup(payload, { database, confirm: () => false })
    expect(result).toEqual({ restored: false })
    expect(await database.ingredients.count()).toBe(1)
  })

  it('preserves unknown fields and tables from peer schema additions', async () => {
    const payload = await buildBackup(database)
    const raw = JSON.parse(JSON.stringify(payload)) as {
      tables: Record<string, unknown[]>
    }
    const ingredient = raw.tables.ingredients[0] as Record<string, unknown>
    ingredient.peerExtraField = 'keep-me'
    ingredient.nutrientIds = ['nut-protein', 'nut-iron']
    raw.tables.futurePeerTable = [{ id: 'future-1', label: 'hello', note: 42 }]

    const validated = parseBackup(raw)
    expect(
      (validated.tables.ingredients[0] as { peerExtraField?: string }).peerExtraField,
    ).toBe('keep-me')
    expect(
      (validated.tables as { futurePeerTable?: { id: string }[] }).futurePeerTable?.[0]?.id,
    ).toBe('future-1')

    await restoreBackup(validated, { database, confirm: () => true })
    const restoredIngredient = await database.ingredients.get('ing-test')
    expect((restoredIngredient as { peerExtraField?: string } | undefined)?.peerExtraField).toBe(
      'keep-me',
    )
    expect(restoredIngredient?.nutrientIds).toEqual(['nut-protein', 'nut-iron'])
  })

  it('round-trips mealTimeLogs with Blob[] photos', async () => {
    await database.mealTimeLogs.put({
      id: '2026-11-29:slot-dinner',
      date: '2026-11-29',
      slotId: 'slot-dinner',
      status: 'feeding_completed',
      statusTimes: {
        being_fed: '2026-11-29T18:30:00.000Z',
        feeding_completed: '2026-11-29T19:00:00.000Z',
      },
      statusHistory: [
        { status: 'being_fed', at: '2026-11-29T18:30:00.000Z' },
        { status: 'feeding_completed', at: '2026-11-29T19:00:00.000Z' },
      ],
      photos: [
        new Blob([new Uint8Array([21, 22, 23])], { type: 'image/jpeg' }),
        new Blob([new Uint8Array([31, 32])], { type: 'image/png' }),
      ],
      note: 'Ate well',
    })

    const payload = await buildBackup(database)
    expect(payload.tables.mealTimeLogs).toHaveLength(1)
    expect(payload.tables.mealTimeLogs[0]?.photos).toHaveLength(2)
    expect(payload.tables.mealTimeLogs[0]?.photos[0]).toMatch(/^data:image\/jpeg;base64,/)
    expect(payload.tables.mealTimeLogs[0]?.photos[1]).toMatch(/^data:image\/png;base64,/)

    const validated = parseBackup(JSON.parse(JSON.stringify(payload)))
    await database.mealTimeLogs.clear()
    expect(await database.mealTimeLogs.count()).toBe(0)

    await restoreBackup(validated, { database, confirm: () => true })
    const restored = await database.mealTimeLogs.get('2026-11-29:slot-dinner')
    expect(restored?.status).toBe('feeding_completed')
    expect(restored?.note).toBe('Ate well')
    expect(restored?.photos).toHaveLength(2)
    expect(restored?.photos[0]).toBeInstanceOf(Blob)
    expect(restored?.photos[1]).toBeInstanceOf(Blob)
    expect(await blobBytes(restored!.photos[0]!)).toEqual(new Uint8Array([21, 22, 23]))
    expect(await blobBytes(restored!.photos[1]!)).toEqual(new Uint8Array([31, 32]))
  })
})
