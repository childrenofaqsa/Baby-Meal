import { db, type CareLog } from '@/db'

export type CareLogKind = CareLog['kind']

export function careLogId(kind: CareLogKind, itemId: string, date: string) {
  return `${kind}:${itemId}:${date}`
}

export function isCareDone(
  logs: CareLog[],
  kind: CareLogKind,
  itemId: string,
): boolean {
  return logs.some((l) => l.kind === kind && l.itemId === itemId && l.done)
}

/** Toggle done for a care item on a given date. Shared by Care and Feeding. */
export async function toggleCareDone(
  kind: CareLogKind,
  itemId: string,
  date: string,
  currentlyDone: boolean,
): Promise<void> {
  const done = !currentlyDone
  const existing = await db.careLogs
    .where('date')
    .equals(date)
    .filter((l) => l.kind === kind && l.itemId === itemId)
    .first()

  const id = existing?.id ?? careLogId(kind, itemId, date)
  const log: CareLog = {
    id,
    kind,
    itemId,
    date,
    done,
    at: done ? new Date().toISOString() : undefined,
  }
  await db.careLogs.put(log)
}
