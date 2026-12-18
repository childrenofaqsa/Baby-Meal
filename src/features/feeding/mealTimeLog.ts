import {
  db,
  type FeedingEntry,
  type MealStatus,
  type MealTimeLog,
  type MealTimeStatus,
  type PlanEntry,
} from '@/db'

export type SlotItem =
  | { kind: 'plan'; entry: PlanEntry }
  | { kind: 'feeding'; entry: FeedingEntry }

export function mealTimeLogId(date: string, slotId: string): string {
  return `${date}:${slotId}`
}

function emptyMealTimeLog(date: string, slotId: string): MealTimeLog {
  return {
    id: mealTimeLogId(date, slotId),
    date,
    slotId,
    status: null,
    statusTimes: {},
    statusHistory: [],
    photos: [],
    note: '',
  }
}

async function applyPlanStatus(
  planIds: string[],
  status: MealStatus,
  servedAt: string | null,
): Promise<void> {
  if (planIds.length === 0) return
  const uniqueIds = [...new Set(planIds)]
  await Promise.all(
    uniqueIds.map((id) =>
      db.planEntries
        .where('id')
        .equals(id)
        .modify((row) => {
          row.status = status
          if (servedAt) {
            row.servedAt = servedAt
          } else {
            delete row.servedAt
          }
        }),
    ),
  )
}

async function syncSlotItemsForStatus(
  items: SlotItem[],
  status: MealTimeStatus | null,
  at: string | null,
): Promise<void> {
  const directPlanIds: string[] = []
  const feedingEntries: FeedingEntry[] = []
  const sourcePlanIds: string[] = []

  for (const item of items) {
    if (item.kind === 'plan') {
      directPlanIds.push(item.entry.id)
    } else {
      feedingEntries.push(item.entry)
      sourcePlanIds.push(...item.entry.sourcePlanEntryIds)
    }
  }

  const allPlanIds = [...directPlanIds, ...sourcePlanIds]

  if (status === 'being_fed') {
    await applyPlanStatus(allPlanIds, 'feeding', null)
    await Promise.all(
      feedingEntries.map((entry) =>
        db.feedingEntries
          .where('id')
          .equals(entry.id)
          .modify((row) => {
            row.status = 'ready'
            delete row.servedAt
          }),
      ),
    )
    return
  }

  if (status === 'feeding_completed') {
    const servedAt = at ?? new Date().toISOString()
    await applyPlanStatus(allPlanIds, 'fed', servedAt)
    await Promise.all(
      feedingEntries.map((entry) =>
        db.feedingEntries.update(entry.id, {
          status: 'served',
          servedAt,
        }),
      ),
    )
    return
  }

  if (status === 'discarded') {
    await applyPlanStatus(allPlanIds, 'discarded', null)
    await Promise.all(
      feedingEntries.map((entry) =>
        db.feedingEntries
          .where('id')
          .equals(entry.id)
          .modify((row) => {
            row.status = 'discarded'
            delete row.servedAt
          }),
      ),
    )
    return
  }

  // status === null: revert underlying items to cooked / ready
  await applyPlanStatus(allPlanIds, 'cooked', null)
  await Promise.all(
    feedingEntries.map((entry) =>
      db.feedingEntries
        .where('id')
        .equals(entry.id)
        .modify((row) => {
          row.status = 'ready'
          delete row.servedAt
        }),
    ),
  )
}

/**
 * Mark a mealtime status active, automatically recording its timestamp in
 * `statusTimes` and appending to `statusHistory`, and sync slot items.
 */
export async function pressMealTimeStatus(
  date: string,
  slotId: string,
  status: MealTimeStatus,
  items: SlotItem[],
  now: string = new Date().toISOString(),
): Promise<MealTimeLog> {
  const id = mealTimeLogId(date, slotId)
  return db.transaction(
    'rw',
    db.mealTimeLogs,
    db.planEntries,
    db.feedingEntries,
    async () => {
      const existing = (await db.mealTimeLogs.get(id)) ?? emptyMealTimeLog(date, slotId)
      const next: MealTimeLog = {
        ...existing,
        status,
        statusTimes: {
          ...existing.statusTimes,
          [status]: now,
        },
        statusHistory: [...existing.statusHistory, { status, at: now }],
      }
      await db.mealTimeLogs.put(next)
      await syncSlotItemsForStatus(items, status, now)
      return next
    },
  )
}

/**
 * Uncheck a previously pressed mealtime status (invoked via long press).
 * Clears `statusTimes[status]`. If it was the active status, falls back to the
 * most recently pressed remaining status (or `null`) and syncs slot items.
 */
export async function uncheckMealTimeStatus(
  date: string,
  slotId: string,
  status: MealTimeStatus,
  items: SlotItem[],
): Promise<MealTimeLog | null> {
  const id = mealTimeLogId(date, slotId)
  return db.transaction(
    'rw',
    db.mealTimeLogs,
    db.planEntries,
    db.feedingEntries,
    async () => {
      const existing = await db.mealTimeLogs.get(id)
      if (!existing) return null

      const nextStatusTimes: Partial<Record<MealTimeStatus, string>> = {
        ...existing.statusTimes,
      }
      delete nextStatusTimes[status]

      let nextStatus: MealTimeStatus | null = existing.status
      let nextAt: string | null = null

      if (existing.status === status) {
        const remaining = (
          Object.entries(nextStatusTimes) as [MealTimeStatus, string | undefined][]
        ).filter((pair): pair is [MealTimeStatus, string] => Boolean(pair[1]))

        if (remaining.length > 0) {
          remaining.sort((a, b) => b[1].localeCompare(a[1]))
          nextStatus = remaining[0][0]
          nextAt = remaining[0][1]
        } else {
          nextStatus = null
          nextAt = null
        }
      }

      const next: MealTimeLog = {
        ...existing,
        status: nextStatus,
        statusTimes: nextStatusTimes,
      }
      await db.mealTimeLogs.put(next)

      if (existing.status === status) {
        await syncSlotItemsForStatus(items, nextStatus, nextAt)
      }

      return next
    },
  )
}

/** Append one or more compressed photo blobs to a mealtime log. */
export async function addMealTimePhotos(
  date: string,
  slotId: string,
  newPhotos: Blob[],
): Promise<MealTimeLog | null> {
  if (newPhotos.length === 0) return null
  const id = mealTimeLogId(date, slotId)
  return db.transaction('rw', db.mealTimeLogs, async () => {
    const existing = (await db.mealTimeLogs.get(id)) ?? emptyMealTimeLog(date, slotId)
    const next: MealTimeLog = {
      ...existing,
      photos: [...existing.photos, ...newPhotos],
    }
    await db.mealTimeLogs.put(next)
    return next
  })
}

/** Remove a photo at the given index from a mealtime log. */
export async function removeMealTimePhoto(
  date: string,
  slotId: string,
  index: number,
): Promise<MealTimeLog | null> {
  const id = mealTimeLogId(date, slotId)
  return db.transaction('rw', db.mealTimeLogs, async () => {
    const existing = await db.mealTimeLogs.get(id)
    if (!existing || index < 0 || index >= existing.photos.length) return existing ?? null
    const next: MealTimeLog = {
      ...existing,
      photos: existing.photos.filter((_, i) => i !== index),
    }
    await db.mealTimeLogs.put(next)
    return next
  })
}

/** Save the mealtime-level note. */
export async function updateMealTimeNote(
  date: string,
  slotId: string,
  note: string,
): Promise<MealTimeLog> {
  const id = mealTimeLogId(date, slotId)
  return db.transaction('rw', db.mealTimeLogs, async () => {
    const existing = (await db.mealTimeLogs.get(id)) ?? emptyMealTimeLog(date, slotId)
    if (existing.note === note && (await db.mealTimeLogs.get(id))) {
      return existing
    }
    const next: MealTimeLog = {
      ...existing,
      note,
    }
    await db.mealTimeLogs.put(next)
    return next
  })
}
