import { useEffect, useState } from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronUp, GripVertical, Plus, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Category } from '@/db'

function SortableCategoryRow({
  cat,
  index,
  total,
  onMove,
  onRename,
  onRemove,
}: {
  cat: Category
  index: number
  total: number
  onMove: (index: number, dir: -1 | 1) => void
  onRename: (id: string, name: string) => Promise<boolean>
  onRemove: (cat: Category) => void
}) {
  const [draft, setDraft] = useState(cat.name)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: cat.id })

  useEffect(() => {
    setDraft(cat.name)
  }, [cat.name])

  const commit = async () => {
    const trimmed = draft.trim()
    if (!trimmed) {
      setDraft(cat.name)
      return
    }
    if (trimmed === cat.name) return
    const ok = await onRename(cat.id, trimmed)
    if (!ok) setDraft(cat.name)
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
      }}
      className="flex items-center gap-2 rounded-2xl bg-surface p-3 shadow-sm"
    >
      <button
        type="button"
        aria-label={`Drag to reorder ${cat.name}`}
        className="touch-none cursor-grab rounded-lg p-1 text-muted hover:bg-lilac active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>

      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          aria-label={`Move ${cat.name} up`}
          onClick={() => onMove(index, -1)}
          disabled={index === 0}
          className="rounded-lg p-1 text-muted hover:bg-lilac disabled:opacity-30"
        >
          <ChevronUp className="size-4" />
        </button>
        <button
          type="button"
          aria-label={`Move ${cat.name} down`}
          onClick={() => onMove(index, 1)}
          disabled={index === total - 1}
          className="rounded-lg p-1 text-muted hover:bg-lilac disabled:opacity-30"
        >
          <ChevronDown className="size-4" />
        </button>
      </div>

      <input
        value={draft}
        aria-label={`Rename ${cat.name}`}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur()
          } else if (e.key === 'Escape') {
            setDraft(cat.name)
            e.currentTarget.blur()
          }
        }}
        className="min-w-0 flex-1 rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
      />

      <button
        type="button"
        aria-label={`Delete ${cat.name}`}
        onClick={() => onRemove(cat)}
        className="rounded-lg p-2 text-danger hover:bg-rose-50"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  )
}

export function CategoryManager() {
  const categories = useLiveQuery(async () => {
    const rows = await db.categories.toArray()
    return rows.sort((a, b) => a.order - b.order)
  }, [])
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  )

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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = categories.findIndex((c) => c.id === active.id)
    const newIndex = categories.findIndex((c) => c.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    void persistOrder(arrayMove(categories, oldIndex, newIndex))
  }

  const rename = async (id: string, name: string): Promise<boolean> => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Type name cannot be empty.')
      return false
    }
    setError(null)
    await db.categories.update(id, { name: trimmed })
    return true
  }

  const remove = async (cat: Category) => {
    const used = await db.ingredients.where('categoryId').equals(cat.id).count()
    const remaining = categories.filter((c) => c.id !== cat.id)
    const fallback = remaining[0] ?? null

    const message =
      used > 0
        ? fallback
          ? `Delete type “${cat.name}”? ${used} ingredient${used === 1 ? '' : 's'} use this type and will be moved to “${fallback.name}”.`
          : `Delete type “${cat.name}”? ${used} ingredient${used === 1 ? '' : 's'} use this type and will become uncategorized.`
        : `Delete type “${cat.name}”?`

    if (!window.confirm(message)) return

    const nextCategoryId = fallback?.id ?? ''
    await db.transaction('rw', db.categories, db.ingredients, async () => {
      if (used > 0) {
        await db.ingredients
          .where('categoryId')
          .equals(cat.id)
          .modify({ categoryId: nextCategoryId })
      }
      await db.categories.delete(cat.id)
      await Promise.all(
        remaining.map((row, index) => db.categories.update(row.id, { order: index })),
      )
    })
    setError(null)
  }

  const add = async () => {
    const name = newName.trim()
    if (!name) {
      setError('Enter a type name.')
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
      {categories.length === 0 ? (
        <p className="rounded-2xl bg-surface px-3 py-3 text-sm text-muted shadow-sm">
          No ingredient types yet.
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={categories.map((c) => c.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-2">
              {categories.map((cat, index) => (
                <SortableCategoryRow
                  key={cat.id}
                  cat={cat}
                  index={index}
                  total={categories.length}
                  onMove={(idx, dir) => void move(idx, dir)}
                  onRename={rename}
                  onRemove={(target) => void remove(target)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {adding ? (
        <div className="rounded-2xl border border-dashed border-border bg-lilac-soft p-3">
          <input
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value)
              setError(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void add()
            }}
            placeholder="Ingredient type name"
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
          Add ingredient type
        </button>
      )}

      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  )
}
