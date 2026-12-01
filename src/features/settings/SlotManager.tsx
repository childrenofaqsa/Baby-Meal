import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Slot } from '@/db'

export function SlotManager() {
  const slots = useLiveQuery(async () => {
    const rows = await db.slots.toArray()
    return rows.sort((a, b) => a.order - b.order)
  }, [])
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newTime, setNewTime] = useState('12:00')
  const [error, setError] = useState<string | null>(null)

  if (!slots) return <p className="text-sm text-muted">Loading…</p>

  const persistOrder = async (next: Slot[]) => {
    await db.transaction('rw', db.slots, async () => {
      await Promise.all(
        next.map((slot, index) => db.slots.update(slot.id, { order: index })),
      )
    })
  }

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= slots.length) return
    const next = slots.slice()
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    await persistOrder(next)
  }

  const updateSlot = async (id: string, patch: Partial<Slot>) => {
    if (patch.name !== undefined) {
      const trimmed = patch.name.trim()
      if (!trimmed) {
        setError('Slot name cannot be empty.')
        return
      }
      patch = { ...patch, name: trimmed }
    }
    setError(null)
    await db.slots.update(id, patch)
  }

  const removeSlot = async (id: string) => {
    if (slots.length <= 1) {
      window.alert('Keep at least one day slot.')
      return
    }
    const planned = await db.planEntries.where('slotId').equals(id).count()
    const message =
      planned > 0
        ? `Remove this slot and delete ${planned} planned meal${planned === 1 ? '' : 's'} linked to it?`
        : 'Remove this slot?'
    if (!window.confirm(message)) return

    await db.transaction('rw', [db.slots, db.planEntries], async () => {
      await db.planEntries.where('slotId').equals(id).delete()
      await db.slots.delete(id)
    })
    const remaining = slots.filter((s) => s.id !== id)
    await persistOrder(remaining)
    setError(null)
  }

  const addSlot = async () => {
    const name = newName.trim()
    if (!name) {
      setError('Enter a slot name.')
      return
    }
    await db.slots.put({
      id: crypto.randomUUID(),
      name,
      defaultTime: newTime,
      order: slots.length,
    })
    setNewName('')
    setNewTime('12:00')
    setAdding(false)
    setError(null)
  }

  return (
    <div className="flex flex-col gap-2">
      {slots.map((slot, index) => (
        <div
          key={slot.id}
          className="rounded-2xl bg-surface p-3 shadow-sm"
        >
          <div className="flex items-start gap-2">
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                aria-label="Move up"
                onClick={() => void move(index, -1)}
                disabled={index === 0}
                className="rounded-lg p-2 text-muted disabled:opacity-30 hover:bg-lilac"
              >
                <ChevronUp className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Move down"
                onClick={() => void move(index, 1)}
                disabled={index === slots.length - 1}
                className="rounded-lg p-2 text-muted disabled:opacity-30 hover:bg-lilac"
              >
                <ChevronDown className="size-5" />
              </button>
            </div>
            <div className="flex-1 space-y-2">
              <input
                value={slot.name}
                onChange={(e) => void updateSlot(slot.id, { name: e.target.value })}
                onBlur={(e) => {
                  if (!e.target.value.trim()) {
                    // Revert empty rename visually via live query; keep last good name.
                    e.target.value = slot.name
                  }
                }}
                className="w-full rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
              <label className="flex items-center gap-2 text-xs text-muted">
                Default time
                <input
                  type="time"
                  value={slot.defaultTime}
                  onChange={(e) =>
                    void updateSlot(slot.id, { defaultTime: e.target.value })
                  }
                  className="rounded-xl border border-border bg-lilac-soft px-2 py-1.5 text-sm text-ink outline-none focus:border-primary"
                />
              </label>
            </div>
            <button
              type="button"
              aria-label={`Remove ${slot.name}`}
              onClick={() => void removeSlot(slot.id)}
              className="rounded-lg p-2 text-danger hover:bg-rose-50"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ))}

      {adding ? (
        <div className="rounded-2xl border border-dashed border-border bg-lilac-soft p-3">
          <input
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value)
              setError(null)
            }}
            placeholder="Slot name"
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="mt-2 rounded-xl border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-primary"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => void addSlot()}
              className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false)
                setError(null)
              }}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-3 py-3 text-sm font-semibold text-primary"
        >
          <Plus className="size-4" />
          Add slot
        </button>
      )}

      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  )
}
