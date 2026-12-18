import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, type FeedingEntry, type PlanEntry } from '@/db'
import {
  addMealTimePhotos,
  mealTimeLogId,
  pressMealTimeStatus,
  removeMealTimePhoto,
  type SlotItem,
  uncheckMealTimeStatus,
  updateMealTimeNote,
} from './mealTimeLog'

function makePlan(id: string, overrides?: Partial<PlanEntry>): PlanEntry {
  return {
    id,
    date: '2026-12-18',
    slotId: 'slot-lunch',
    mealId: 'meal-1',
    serveAt: '2026-12-18T12:00:00.000Z',
    status: 'cooked',
    remark: '',
    ...overrides,
  }
}

function makeFeeding(id: string, overrides?: Partial<FeedingEntry>): FeedingEntry {
  return {
    id,
    date: '2026-12-18',
    name: 'Banana puree',
    type: 'Puree',
    serveAt: '2026-12-18T12:15:00.000Z',
    note: '',
    status: 'ready',
    isUnplanned: true,
    sourcePlanEntryIds: [],
    ...overrides,
  }
}

describe('mealTimeLog helpers', () => {
  beforeEach(async () => {
    await db.open()
    await db.mealTimeLogs.clear()
    await db.planEntries.clear()
    await db.feedingEntries.clear()
  })

  afterEach(async () => {
    db.close()
    await indexedDB.deleteDatabase('baby-meal-db')
  })

  it('records timestamps and status history across being_fed -> feeding_completed and syncs items', async () => {
    const plan = makePlan('plan-1')
    const feeding = makeFeeding('feed-1')
    await db.planEntries.put(plan)
    await db.feedingEntries.put(feeding)

    const items: SlotItem[] = [
      { kind: 'plan', entry: plan },
      { kind: 'feeding', entry: feeding },
    ]

    const t1 = '2026-12-18T12:05:00.000Z'
    const log1 = await pressMealTimeStatus('2026-12-18', 'slot-lunch', 'being_fed', items, t1)
    expect(log1.id).toBe(mealTimeLogId('2026-12-18', 'slot-lunch'))
    expect(log1.status).toBe('being_fed')
    expect(log1.statusTimes.being_fed).toBe(t1)
    expect(log1.statusHistory).toEqual([{ status: 'being_fed', at: t1 }])
    expect((await db.planEntries.get('plan-1'))?.status).toBe('feeding')
    expect((await db.feedingEntries.get('feed-1'))?.status).toBe('ready')

    const t2 = '2026-12-18T12:25:00.000Z'
    const log2 = await pressMealTimeStatus(
      '2026-12-18',
      'slot-lunch',
      'feeding_completed',
      items,
      t2,
    )
    expect(log2.status).toBe('feeding_completed')
    expect(log2.statusTimes).toEqual({
      being_fed: t1,
      feeding_completed: t2,
    })
    expect(log2.statusHistory).toEqual([
      { status: 'being_fed', at: t1 },
      { status: 'feeding_completed', at: t2 },
    ])
    expect((await db.planEntries.get('plan-1'))?.status).toBe('fed')
    expect((await db.planEntries.get('plan-1'))?.servedAt).toBe(t2)
    expect((await db.feedingEntries.get('feed-1'))?.status).toBe('served')
    expect((await db.feedingEntries.get('feed-1'))?.servedAt).toBe(t2)
  })

  it('long-press uncheck falls back to most recent remaining status and reverts items', async () => {
    const plan = makePlan('plan-1')
    const feeding = makeFeeding('feed-1')
    await db.planEntries.put(plan)
    await db.feedingEntries.put(feeding)

    const items: SlotItem[] = [
      { kind: 'plan', entry: plan },
      { kind: 'feeding', entry: feeding },
    ]

    const t1 = '2026-12-18T12:05:00.000Z'
    const t2 = '2026-12-18T12:25:00.000Z'
    await pressMealTimeStatus('2026-12-18', 'slot-lunch', 'being_fed', items, t1)
    await pressMealTimeStatus('2026-12-18', 'slot-lunch', 'feeding_completed', items, t2)

    // Uncheck feeding_completed -> falls back to being_fed
    const afterUncheckCompleted = await uncheckMealTimeStatus(
      '2026-12-18',
      'slot-lunch',
      'feeding_completed',
      items,
    )
    expect(afterUncheckCompleted?.status).toBe('being_fed')
    expect(afterUncheckCompleted?.statusTimes.feeding_completed).toBeUndefined()
    expect(afterUncheckCompleted?.statusTimes.being_fed).toBe(t1)
    expect((await db.planEntries.get('plan-1'))?.status).toBe('feeding')
    expect((await db.planEntries.get('plan-1'))?.servedAt).toBeUndefined()
    expect((await db.feedingEntries.get('feed-1'))?.status).toBe('ready')

    // Uncheck being_fed -> falls back to null, items revert to cooked / ready
    const afterUncheckBeingFed = await uncheckMealTimeStatus(
      '2026-12-18',
      'slot-lunch',
      'being_fed',
      items,
    )
    expect(afterUncheckBeingFed?.status).toBeNull()
    expect(afterUncheckBeingFed?.statusTimes).toEqual({})
    expect((await db.planEntries.get('plan-1'))?.status).toBe('cooked')
    expect((await db.feedingEntries.get('feed-1'))?.status).toBe('ready')
  })

  it('discarded status marks items discarded and unchecking reverts them', async () => {
    const plan = makePlan('plan-1')
    const feeding = makeFeeding('feed-1')
    await db.planEntries.put(plan)
    await db.feedingEntries.put(feeding)

    const items: SlotItem[] = [
      { kind: 'plan', entry: plan },
      { kind: 'feeding', entry: feeding },
    ]

    await pressMealTimeStatus(
      '2026-12-18',
      'slot-lunch',
      'discarded',
      items,
      '2026-12-18T12:30:00.000Z',
    )
    expect((await db.planEntries.get('plan-1'))?.status).toBe('discarded')
    expect((await db.feedingEntries.get('feed-1'))?.status).toBe('discarded')

    await uncheckMealTimeStatus('2026-12-18', 'slot-lunch', 'discarded', items)
    expect((await db.planEntries.get('plan-1'))?.status).toBe('cooked')
    expect((await db.feedingEntries.get('feed-1'))?.status).toBe('ready')
  })

  it('adds and removes multiple mealtime photos and updates mealtime note', async () => {
    const photoA = new Blob(['a'], { type: 'image/jpeg' })
    const photoB = new Blob(['b'], { type: 'image/png' })

    const withPhotos = await addMealTimePhotos('2026-12-18', 'slot-dinner', [photoA, photoB])
    expect(withPhotos?.photos).toHaveLength(2)

    const afterRemove = await removeMealTimePhoto('2026-12-18', 'slot-dinner', 0)
    expect(afterRemove?.photos).toHaveLength(1)
    expect(afterRemove?.photos[0]?.type).toBe('image/png')

    const withNote = await updateMealTimeNote('2026-12-18', 'slot-dinner', 'Loved the avocado')
    expect(withNote.note).toBe('Loved the avocado')
    expect(withNote.photos).toHaveLength(1)
  })
})
