import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, FolderOpen, HardDrive, Shield, Upload } from 'lucide-react'
import {
  canRestoreFromOpfs,
  downloadBackup,
  getAutoBackupIntervalHours,
  getBackupFolderHandle,
  isAutoBackupEnabled,
  LAST_BACKUP_AT_META_KEY,
  pickBackupFolder,
  clearBackupFolder,
  restoreFromFile,
  restoreFromOpfsBackup,
  runBackupNow,
  setAutoBackupEnabled,
  supportsBackupFolderPicker,
  db,
} from '@/db'
import {
  getPersistentStorageStatus,
  requestPersistentStorage,
  type PersistentStorageStatus,
} from '@/lib/persistentStorage'

function formatBytes(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function formatWhen(iso: string | null): string {
  if (!iso) return 'Never'
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return 'Never'
  return d.toLocaleString()
}

export function BackupSection() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [storage, setStorage] = useState<PersistentStorageStatus | null>(null)
  const [folderName, setFolderName] = useState<string | null>(null)
  const [folderSupported] = useState(() => supportsBackupFolderPicker())
  const [autoEnabled, setAutoEnabled] = useState(true)
  const [intervalHours, setIntervalHours] = useState(24)
  const [hasOpfs, setHasOpfs] = useState(false)

  const lastBackupRow = useLiveQuery(() => db.meta.get(LAST_BACKUP_AT_META_KEY), [])
  const lastBackupAt = lastBackupRow?.value ?? null

  const refresh = useCallback(async () => {
    const [storageStatus, handle, enabled, hours, opfs] = await Promise.all([
      getPersistentStorageStatus(),
      getBackupFolderHandle(),
      isAutoBackupEnabled(),
      getAutoBackupIntervalHours(),
      canRestoreFromOpfs(),
    ])
    setStorage(storageStatus)
    setFolderName(handle?.name ?? null)
    setAutoEnabled(enabled)
    setIntervalHours(hours)
    setHasOpfs(opfs)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const handleExport = async () => {
    setBusy(true)
    setStatus(null)
    try {
      await downloadBackup()
      setStatus('Backup downloaded.')
      await refresh()
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setBusy(false)
    }
  }

  const handleRestore = async (file: File) => {
    setBusy(true)
    setStatus(null)
    try {
      const { restored } = await restoreFromFile(file)
      if (restored) {
        setStatus('Restore complete. Reloading…')
        window.location.reload()
        return
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Restore failed')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const handlePersist = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const ok = await requestPersistentStorage()
      setStatus(
        ok
          ? 'Browser agreed to keep app data when storage is low.'
          : 'Browser did not grant persistent storage. Export backups regularly.',
      )
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  const handleLinkFolder = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const handle = await pickBackupFolder()
      setFolderName(handle.name)
      const result = await runBackupNow()
      setStatus(
        result.folderWrite
          ? `Linked “${handle.name}” and wrote the latest backup.`
          : `Linked “${handle.name}”. ${result.error ?? 'Could not write yet.'}`,
      )
      await refresh()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStatus(null)
      } else {
        setStatus(err instanceof Error ? err.message : 'Could not link folder')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleUnlinkFolder = async () => {
    setBusy(true)
    try {
      await clearBackupFolder()
      setFolderName(null)
      setStatus('Backup folder unlinked.')
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  const handleAutoToggle = async (enabled: boolean) => {
    setAutoEnabled(enabled)
    await setAutoBackupEnabled(enabled)
    if (enabled) {
      const result = await runBackupNow()
      setStatus(
        result.ran
          ? result.folderWrite
            ? 'Automatic backups on. Wrote to the linked folder.'
            : result.opfsWrite
              ? 'Automatic backups on. Saved a private device snapshot.'
              : 'Automatic backups on.'
          : result.error ?? 'Automatic backups on.',
      )
      await refresh()
    }
  }

  const handleBackupNow = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const result = await runBackupNow()
      if (result.folderWrite) setStatus('Backup written to the linked folder.')
      else if (result.opfsWrite) setStatus('Private device snapshot saved.')
      else setStatus(result.error ?? 'Backup did not complete.')
      await refresh()
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Backup failed')
    } finally {
      setBusy(false)
    }
  }

  const handleRestoreOpfs = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const { restored } = await restoreFromOpfsBackup()
      if (restored) {
        setStatus('Restored from the private device snapshot. Reloading…')
        window.location.reload()
        return
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Restore failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-surface p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">Device storage</p>
            <p className="mt-1 text-sm text-muted">
              {storage?.persisted
                ? 'Persistent storage is on — the browser is less likely to clear meal data under pressure.'
                : storage?.supported
                  ? 'Ask the browser to keep IndexedDB data across updates and low-storage cleanup.'
                  : 'This browser does not expose persistent storage controls.'}
            </p>
            {storage ? (
              <p className="mt-2 text-xs text-muted">
                Using {formatBytes(storage.usage)}
                {storage.quota !== null ? ` of ${formatBytes(storage.quota)}` : ''}
              </p>
            ) : null}
            {storage?.supported && !storage.persisted ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePersist()}
                className="mt-3 rounded-2xl border border-border bg-lilac-soft px-4 py-2 text-sm font-semibold text-ink hover:bg-lilac disabled:opacity-60"
              >
                Keep data on this device
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-surface p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <HardDrive className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">Automatic backups</p>
            <p className="mt-1 text-sm text-muted">
              Writes a JSON snapshot about every {intervalHours} hours
              {folderSupported ? ' to a linked folder when available,' : ''} and keeps a private
              copy in the app for recovery on this device.
            </p>
            <label className="mt-3 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={autoEnabled}
                disabled={busy}
                onChange={(e) => void handleAutoToggle(e.target.checked)}
                className="mt-1 size-4 accent-[var(--color-primary)]"
              />
              <span className="text-sm font-semibold text-ink">Enable automatic backups</span>
            </label>
            <p className="mt-2 text-xs text-muted">Last backup: {formatWhen(lastBackupAt)}</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleBackupNow()}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-lilac disabled:opacity-60"
              >
                Backup now
              </button>
              {hasOpfs ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRestoreOpfs()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-lilac disabled:opacity-60"
                >
                  Restore device snapshot
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {folderSupported ? (
        <div className="rounded-2xl bg-surface p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <FolderOpen className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Backup folder</p>
              <p className="mt-1 text-sm text-muted">
                {folderName
                  ? `Linked folder: ${folderName}. Files survive clearing site data if the folder is outside the browser.`
                  : 'Link a Documents folder so automatic backups stay on disk after reinstalls.'}
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleLinkFolder()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                >
                  {folderName ? 'Change folder…' : 'Link backup folder…'}
                </button>
                {folderName ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleUnlinkFolder()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-lilac disabled:opacity-60"
                  >
                    Unlink
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl bg-surface p-4 shadow-sm">
        <p className="text-sm text-muted">
          Manual export downloads every table as JSON (photos as data URLs). Restore replaces all
          local data from a previous file.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            <Download className="size-4" />
            Export backup
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-lilac-soft px-4 py-3 text-sm font-semibold text-ink hover:bg-lilac disabled:opacity-60"
          >
            <Upload className="size-4" />
            Restore…
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleRestore(file)
            }}
          />
        </div>
        {status ? <p className="mt-3 text-sm text-muted">{status}</p> : null}
      </div>
    </div>
  )
}
