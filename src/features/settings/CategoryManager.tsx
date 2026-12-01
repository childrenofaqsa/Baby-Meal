import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Category } from '@/db'

export function CategoryManager() {
  const categories = useLiveQuery(async () => {
    const rows = await db.categories.toArray()
    return rows.sort((a, b) => a.order - b.order)
  }, [])
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!categories) return <p className="text-sm text-muted">Loading…</p>

  const persistOrder = async (next: Category[]) => {
    await db.transaction('rw', db.categories, async () => {
      await Promise.all(
        next.map((cat, index) => db.categories.update(cat.id, { order: index })),
      )
    })
  }

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= categories.length) return
    const next = categories.slice()
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    await persistOrder(next)
  }

  const rename = async (id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Category name cannot be empty.')
      return
    }
    setError(null)
    await db.categories.update(id, { name: trimmed })
  }

  const remove = async (id: string) => {
    const used = await db.ingredients.where('categoryId').equals(id).count()
    if (used > 0) {
      window.alert(
        `Cannot remove: ${used} ingredient${used === 1 ? '' : 's'} still use this category.`,
      )
      return
    }
    if (!window.confirm('Remove this category?')) return
    await db.categories.delete(id)
    await persistOrder(categories.filter((c) => c.id !== id))
    setError(null)
  }

  const add = async () => {
    const name = newName.trim()
    if (!name) {
      setError('Enter a category name.')
      return
    }
    await db.categories.put({
      id: crypto.randomUUID(),
      name,
      order: categories.length,
    })
    setNewName('')
    setAdding(false)
    setError(null)
  }

  return (
    <div className="flex flex-col gap-2">
      {categories.map((cat, index) => (
        <div key={cat.id} className="flex items-center gap-2 rounded-2xl bg-surface p-3 shadow-sm">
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
              disabled={index === categories.length - 1}
              className="rounded-lg p-1 text-muted disabled:opacity-30 hover:bg-lilac"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
          <input
            value={cat.name}
            onChange={(e) => void rename(cat.id, e.target.value)}
            onBlur={(e) => {
              if (!e.target.value.trim()) {
                e.target.value = cat.name
              }
            }}
            className="flex-1 rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
          />
          <button
            type="button"
            aria-label={`Remove ${cat.name}`}
            onClick={() => void remove(cat.id)}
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
            placeholder="Category name"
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
          Add category
        </button>
      )}

      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  )
}
