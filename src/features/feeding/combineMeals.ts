import { db, type FeedingEntry, type Meal, type MealStatus, type PlanEntry } from '@/db'

/** Fold cooked (or feeding) plan entries into one combined FeedingEntry. */
export async function combinePlanEntries(
  selected: PlanEntry[],
  mealsById: Map<string, Meal>,
): Promise<string | null> {
  if (selected.length < 2) return null
  const names = selected
    .map((e) => mealsById.get(e.mealId)?.name ?? 'Meal')
    .join(' + ')
  const feedingId = crypto.randomUUID()
  const earliest = [...selected].sort((a, b) => a.serveAt.localeCompare(b.serveAt))[0]
  await db.feedingEntries.put({
    id: feedingId,
    date: earliest.date,
    name: names,
    serveAt: earliest.serveAt,
    note: '',
    status: 'ready',
    isUnplanned: false,
    sourcePlanEntryIds: selected.map((e) => e.id),
  })
  await db.transaction('rw', db.planEntries, async () => {
    await Promise.all(
      selected.map((e) => db.planEntries.update(e.id, { combinedFeedingId: feedingId })),
    )
  })
  return feedingId
}

async function applySourcePlanStatuses(
  sourceIds: string[],
  status: MealStatus,
  servedAt: string | null,
): Promise<void> {
  await Promise.all(
    sourceIds.map((id) =>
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

/** Mark a feeding (combined or unplanned) as served; sync source plan entries to fed. */
export async function serveFeedingEntry(entry: FeedingEntry): Promise<void> {
  const servedAt = new Date().toISOString()
  await db.transaction('rw', db.feedingEntries, db.planEntries, async () => {
    await db.feedingEntries.update(entry.id, {
      status: 'served',
      servedAt,
    })
    await applySourcePlanStatuses(entry.sourcePlanEntryIds, 'fed', servedAt)
  })
}

/** Undo serve on a feeding; revert combined source plan entries to cooked. */
export async function unserveFeedingEntry(entry: FeedingEntry): Promise<void> {
  await db.transaction('rw', db.feedingEntries, db.planEntries, async () => {
    await db.feedingEntries
      .where('id')
      .equals(entry.id)
      .modify((row) => {
        row.status = 'ready'
        delete row.servedAt
      })
    await applySourcePlanStatuses(entry.sourcePlanEntryIds, 'cooked', null)
  })
}

/**
 * Split a combined feeding back into individual plan cards.
 * Keeps fed if the combine was served; otherwise restores cooked and clears the link.
 */
export async function uncombineFeeding(feedingId: string): Promise<void> {
  const feeding = await db.feedingEntries.get(feedingId)
  if (!feeding || feeding.sourcePlanEntryIds.length === 0) return

  await db.transaction('rw', db.feedingEntries, db.planEntries, async () => {
    await Promise.all(
      feeding.sourcePlanEntryIds.map((id) =>
        db.planEntries
          .where('id')
          .equals(id)
          .modify((row) => {
            delete row.combinedFeedingId
            if (feeding.status === 'served') {
              row.status = 'fed'
              if (!row.servedAt) row.servedAt = feeding.servedAt ?? new Date().toISOString()
            } else if (row.status === 'fed' || row.status === 'feeding') {
              row.status = 'cooked'
              delete row.servedAt
            }
          }),
      ),
    )
    await db.feedingEntries.delete(feedingId)
  })
}
