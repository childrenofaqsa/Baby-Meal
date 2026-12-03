/**
 * Separate IDB for FileSystemDirectoryHandle — avoids bumping the app schema
 * when other agents add fields/tables to baby-meal-db.
 */
const DB_NAME = 'baby-meal-backup-handles'
const STORE = 'handles'
const FOLDER_KEY = 'auto-backup-folder'
const DB_VERSION = 1

function openHandlesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = () => reject(request.error ?? new Error('Failed to open handles DB'))
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
  })
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IDB request failed'))
  })
}

export function supportsBackupFolderPicker(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
}

export async function getBackupFolderHandle(): Promise<FileSystemDirectoryHandle | null> {
  if (typeof indexedDB === 'undefined') return null
  try {
    const db = await openHandlesDb()
    try {
      const tx = db.transaction(STORE, 'readonly')
      const value = await idbRequest(tx.objectStore(STORE).get(FOLDER_KEY))
      return (value as FileSystemDirectoryHandle | undefined) ?? null
    } finally {
      db.close()
    }
  } catch {
    return null
  }
}

export async function setBackupFolderHandle(
  handle: FileSystemDirectoryHandle | null,
): Promise<void> {
  const db = await openHandlesDb()
  try {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    if (handle) {
      store.put(handle, FOLDER_KEY)
    } else {
      store.delete(FOLDER_KEY)
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save folder handle'))
      tx.onabort = () => reject(tx.error ?? new Error('Folder handle save aborted'))
    })
  } finally {
    db.close()
  }
}

export async function pickBackupFolder(): Promise<FileSystemDirectoryHandle> {
  const picker = typeof window !== 'undefined' ? window.showDirectoryPicker : undefined
  if (!picker) {
    throw new Error('Folder backup is not supported in this browser')
  }
  const handle = await picker({
    id: 'baby-meal-backups',
    mode: 'readwrite',
    startIn: 'documents',
  })
  await setBackupFolderHandle(handle)
  return handle
}

export async function clearBackupFolder(): Promise<void> {
  await setBackupFolderHandle(null)
}

/** Ensure we still have write permission for a previously linked folder. */
export async function ensureFolderPermission(
  handle: FileSystemDirectoryHandle,
  mode: FileSystemPermissionMode = 'readwrite',
): Promise<boolean> {
  const withPerms = handle as FileSystemDirectoryHandle & {
    queryPermission?: (descriptor?: { mode?: FileSystemPermissionMode }) => Promise<PermissionState>
    requestPermission?: (descriptor?: {
      mode?: FileSystemPermissionMode
    }) => Promise<PermissionState>
  }
  if (typeof withPerms.queryPermission !== 'function') return true
  const descriptor = { mode }
  let state = await withPerms.queryPermission(descriptor)
  if (state === 'granted') return true
  if (typeof withPerms.requestPermission !== 'function') return false
  state = await withPerms.requestPermission(descriptor)
  return state === 'granted'
}
