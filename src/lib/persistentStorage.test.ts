import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getPersistentStorageStatus,
  isStoragePersisted,
  requestPersistentStorage,
} from './persistentStorage'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('persistentStorage', () => {
  it('requests persistence when StorageManager is available', async () => {
    const persist = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('navigator', {
      storage: {
        persist,
        persisted: vi.fn().mockResolvedValue(false),
        estimate: vi.fn().mockResolvedValue({ usage: 10, quota: 100 }),
      },
    })

    await expect(requestPersistentStorage()).resolves.toBe(true)
    expect(persist).toHaveBeenCalledOnce()
  })

  it('reports unsupported when StorageManager is missing', async () => {
    vi.stubGlobal('navigator', {})
    await expect(isStoragePersisted()).resolves.toBe(false)
    const status = await getPersistentStorageStatus()
    expect(status.supported).toBe(false)
    expect(status.persisted).toBe(false)
  })
})
