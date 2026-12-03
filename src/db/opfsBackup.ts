const OPFS_DIR = 'auto-backups'
const OPFS_LATEST = 'baby-meal-backup-latest.json'

async function getBackupDir(
  create: boolean,
): Promise<FileSystemDirectoryHandle | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) {
    return null
  }
  try {
    const root = await navigator.storage.getDirectory()
    return await root.getDirectoryHandle(OPFS_DIR, { create })
  } catch {
    return null
  }
}

export function supportsOpfsBackup(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function'
}

/** Write the latest automatic backup into origin-private file system. */
export async function writeOpfsBackup(json: string): Promise<boolean> {
  const dir = await getBackupDir(true)
  if (!dir) return false
  try {
    const fileHandle = await dir.getFileHandle(OPFS_LATEST, { create: true })
    const writable = await fileHandle.createWritable()
    await writable.write(json)
    await writable.close()
    return true
  } catch {
    return false
  }
}

/** Read the latest OPFS automatic backup JSON, if any. */
export async function readOpfsBackup(): Promise<string | null> {
  const dir = await getBackupDir(false)
  if (!dir) return null
  try {
    const fileHandle = await dir.getFileHandle(OPFS_LATEST)
    const file = await fileHandle.getFile()
    return await file.text()
  } catch {
    return null
  }
}

export async function hasOpfsBackup(): Promise<boolean> {
  const text = await readOpfsBackup()
  return text !== null && text.length > 0
}
