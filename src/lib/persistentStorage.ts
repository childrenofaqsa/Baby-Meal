export type PersistentStorageStatus = {
  supported: boolean
  persisted: boolean
  usage: number | null
  quota: number | null
}

/** Ask the browser to keep origin storage (IndexedDB) from being evicted. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false
  try {
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

export async function isStoragePersisted(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) return false
  try {
    return await navigator.storage.persisted()
  } catch {
    return false
  }
}

export async function getPersistentStorageStatus(): Promise<PersistentStorageStatus> {
  const supported =
    typeof navigator !== 'undefined' &&
    typeof navigator.storage?.persist === 'function' &&
    typeof navigator.storage?.persisted === 'function'

  let persisted = false
  if (supported) {
    try {
      persisted = await navigator.storage.persisted()
    } catch {
      persisted = false
    }
  }

  let usage: number | null = null
  let quota: number | null = null
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const estimate = await navigator.storage.estimate()
      usage = typeof estimate.usage === 'number' ? estimate.usage : null
      quota = typeof estimate.quota === 'number' ? estimate.quota : null
    } catch {
      // ignore
    }
  }

  return { supported, persisted, usage, quota }
}
