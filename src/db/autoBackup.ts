import {
  buildBackup,
  getAutoBackupIntervalHours,
  getLastBackupAt,
  isAutoBackupEnabled,
  markBackupCompleted,
  parseBackup,
  restoreBackup,
  writeBackupToDirectory,
  type RestoreOptions,
  type RestoreResult,
} from './backup'
import {
  ensureFolderPermission,
  getBackupFolderHandle,
} from './backupFolderStore'
import { db, type BabyMealDB } from './database'
import { hasOpfsBackup, readOpfsBackup, writeOpfsBackup } from './opfsBackup'

export type AutoBackupResult = {
  ran: boolean
  reason:
    | 'disabled'
    | 'not-due'
    | 'written'
    | 'opfs-only'
    | 'failed'
  folderWrite: boolean
  opfsWrite: boolean
  error?: string
}

function hoursSince(iso: string | null): number {
  if (!iso) return Number.POSITIVE_INFINITY
  const then = Date.parse(iso)
  if (!Number.isFinite(then)) return Number.POSITIVE_INFINITY
  return (Date.now() - then) / (1000 * 60 * 60)
}

/**
 * If auto-backup is enabled and the interval has elapsed, write:
 * 1) linked folder (survives browser clear) when permitted
 * 2) OPFS latest snapshot (same-origin recovery)
 */
export async function maybeRunAutoBackup(
  database: BabyMealDB = db,
  options: { force?: boolean } = {},
): Promise<AutoBackupResult> {
  const enabled = await isAutoBackupEnabled(database)
  if (!enabled) {
    return { ran: false, reason: 'disabled', folderWrite: false, opfsWrite: false }
  }

  if (!options.force) {
    const last = await getLastBackupAt(database)
    const interval = await getAutoBackupIntervalHours(database)
    if (hoursSince(last) < interval) {
      return { ran: false, reason: 'not-due', folderWrite: false, opfsWrite: false }
    }
  }

  try {
    const payload = await buildBackup(database)
    const json = JSON.stringify(payload, null, 2)

    let folderWrite = false
    const handle = await getBackupFolderHandle()
    if (handle) {
      const allowed = await ensureFolderPermission(handle)
      if (allowed) {
        await writeBackupToDirectory(handle, payload)
        folderWrite = true
      }
    }

    const opfsWrite = await writeOpfsBackup(json)

    // Only advance last-backup timestamp when at least one target succeeded;
    // otherwise the interval would suppress retries after a total failure.
    if (!folderWrite && !opfsWrite) {
      return {
        ran: false,
        reason: 'failed',
        folderWrite: false,
        opfsWrite: false,
        error: 'No backup target available',
      }
    }

    await markBackupCompleted(database, payload.exportedAt)

    return {
      ran: true,
      reason: folderWrite ? 'written' : 'opfs-only',
      folderWrite,
      opfsWrite,
    }
  } catch (err) {
    return {
      ran: false,
      reason: 'failed',
      folderWrite: false,
      opfsWrite: false,
      error: err instanceof Error ? err.message : 'Auto-backup failed',
    }
  }
}

/** Immediately write backup to linked folder and/or OPFS. */
export async function runBackupNow(database: BabyMealDB = db): Promise<AutoBackupResult> {
  return maybeRunAutoBackup(database, { force: true })
}

export async function restoreFromOpfsBackup(
  options: RestoreOptions = {},
): Promise<RestoreResult> {
  const text = await readOpfsBackup()
  if (!text) throw new Error('No automatic backup found on this device')
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('Automatic backup file is not valid JSON')
  }
  const payload = parseBackup(json)
  return restoreBackup(payload, options)
}

export async function canRestoreFromOpfs(): Promise<boolean> {
  return hasOpfsBackup()
}
