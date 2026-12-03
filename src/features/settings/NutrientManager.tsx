import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Nutrient } from '@/db'

export function NutrientManager() {
  const nutrients = useLiveQuery(async () => {
    const rows = await db.nutrients.toArray()
    return rows.sort((a, b) => a.order - b.order)
  }, [])
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!nutrients) return <p className="text-sm text-muted">Loading…</p>

  const persistOrder = async (next: Nutrient[]) => {
    await db.transaction('rw', db.nutrients, async () => {
      await Promise.all(
        next.map((row, index) => db.nutrients.update(row.id, { order: index })),
      )
    })
  }

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= nutrients.length) return
    const next = nutrients.slice()
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    await persistOrder(next)
  }

  const rename = async (id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Nutrient name cannot be empty.')
      return
    }
    setError(null)
    await db.nutrients.update(id, { name: trimmed })
  }

  const remove = async (id: string) => {
    if (!window.confirm('Remove this nutrient from the list?')) return
    await db.transaction('rw', db.nutrients, db.ingredients, async () => {
      await db.nutrients.delete(id)
      await db.ingredients.toCollection().modify((row) => {
        if (Array.isArray(row.nutrientIds) && row.nutrientIds.includes(id)) {
          row.nutrientIds = row.nutrientIds.filter((n) => n !== id)
        }
      })
    })
    await persistOrder(nutrients.filter((n) => n.id !== id))
    setError(null)
  }

  const add = async () => {
    const name = newName.trim()
    if (!name) {
      setError('Enter a nutrient name.')
      return
    }
    await db.nutrients.put({
      id: crypto.randomUUID(),
      name,
      order: nutrients.length,
    })
    setNewName('')
    setAdding(false)
    setError(null)
  }

  return (
    <div className="flex flex-col gap-2">
      {nutrients.map((nutrient, index) => (
        <div
          key={nutrient.id}
          className="flex items-center gap-2 rounded-2xl bg-surface p-3 shadow-sm"
        >
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              aria-label="Move up"
              onClick={() => void move(index, -1)}
              disabled={index === 0}
              className="rounded-lg p-1 text-muted disabled:opacity-30 hover:bg-lilac"
            >
              <ChevronUp className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Move down"
              onClick={() => void move(index, 1)}
              disabled={index === nutrients.length - 1}
              className="rounded-lg p-1 text-muted disabled:opacity-30 hover:bg-lilac"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
          <input
            value={nutrient.name}
            onChange={(e) => void rename(nutrient.id, e.target.value)}
            onBlur={(e) => {
              if (!e.target.value.trim()) {
                e.target.value = nutrient.name
              }
            }}
            className="flex-1 rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
          />
          <button
            type="button"
            aria-label={`Remove ${nutrient.name}`}
            onClick={() => void remove(nutrient.id)}
            className="rounded-lg p-2 text-danger hover:bg-rose-50"
          >
            <Trash2 className="size-4" />
          </button>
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
            placeholder="Nutrient name"
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => void add()}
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
          Add nutrient
        </button>
      )}

      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  )
}
