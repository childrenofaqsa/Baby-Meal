import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { downloadBackup, restoreFromFile } from '@/db'

export function BackupSection() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleExport = async () => {
    setBusy(true)
    setStatus(null)
    try {
      await downloadBackup()
      setStatus('Backup downloaded.')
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
      if (restored) setStatus('Restore complete.')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Restore failed')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="rounded-2xl bg-surface p-4 shadow-sm">
      <p className="text-sm text-muted">
        Export every table to a JSON file (photos stored as data URLs), or restore a
        previous backup. Restore replaces all local data.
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
  )
}
