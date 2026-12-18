import { Check, ChevronDown, ChevronRight } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { db } from '@/db'
import {
  formatAggregatedQuantities,
  type AggregatedIngredient,
} from '@/lib/aggregateIngredients'
import { MealThumb } from './MealThumb'

export function shoppingCheckedMetaKey(date: string): string {
  return `shopping-checked:${date}`
}

export function parseCheckedIds(raw: string | undefined): Set<string> {
  if (!raw) return new Set()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((id): id is string => typeof id === 'string'))
    }
  } catch {
    // ignore malformed persisted state
  }
  return new Set()
}

export function sortByChecked<T extends { ingredientId: string }>(
  items: T[],
  checkedIds: ReadonlySet<string>,
): T[] {
  const unchecked: T[] = []
  const checked: T[] = []
  for (const item of items) {
    if (checkedIds.has(item.ingredientId)) checked.push(item)
    else unchecked.push(item)
  }
  return [...unchecked, ...checked]
}

interface IngredientTotalsListProps {
  title: string
  items: AggregatedIngredient[]
  date?: string
  defaultOpen?: boolean
}

export function IngredientTotalsList({
  title,
  items,
  date,
  defaultOpen = false,
}: IngredientTotalsListProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [localChecked, setLocalChecked] = useState<Set<string>>(() => new Set())

  const metaKey = date ? shoppingCheckedMetaKey(date) : null
  const persistedRow = useLiveQuery(
    () => (metaKey ? db.meta.get(metaKey) : undefined),
    [metaKey],
  )

  const checkedIds = useMemo(
    () => (metaKey ? parseCheckedIds(persistedRow?.value) : localChecked),
    [metaKey, persistedRow?.value, localChecked],
  )

  const sortedItems = useMemo(
    () => sortByChecked(items, checkedIds),
    [items, checkedIds],
  )

  const checkedCount = useMemo(
    () => items.reduce((count, item) => count + (checkedIds.has(item.ingredientId) ? 1 : 0), 0),
    [items, checkedIds],
  )

  const toggleItem = async (ingredientId: string) => {
    if (!metaKey) {
      setLocalChecked((prev) => {
        const next = new Set(prev)
        if (next.has(ingredientId)) next.delete(ingredientId)
        else next.add(ingredientId)
        return next
      })
      return
    }
    const row = await db.meta.get(metaKey)
    const next = parseCheckedIds(row?.value)
    if (next.has(ingredientId)) next.delete(ingredientId)
    else next.add(ingredientId)
    await db.meta.put({ key: metaKey, value: JSON.stringify([...next]) })
  }

  return (
    <div className="rounded-2xl bg-lilac-soft">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-ink"
        aria-expanded={open}
      >
        {open ? (
          <ChevronDown className="size-4 text-primary" aria-hidden />
        ) : (
          <ChevronRight className="size-4 text-primary" aria-hidden />
        )}
        <span className="flex-1">{title}</span>
        <span className="text-xs font-medium text-muted">
          {checkedCount > 0 ? `${checkedCount}/${items.length}` : items.length}
        </span>
      </button>
      {open ? (
        sortedItems.length === 0 ? (
          <p className="px-3 pb-3 text-xs text-muted">No ingredients yet.</p>
        ) : (
          <ul className="space-y-2 px-3 pb-3">
            {sortedItems.map((item) => {
              const checked = checkedIds.has(item.ingredientId)
              return (
                <li
                  key={item.ingredientId}
                  className={`flex items-center gap-2 text-sm transition-opacity ${
                    checked ? 'opacity-55' : ''
                  }`}
                >
                  <MealThumb
                    name={item.name}
                    imageUrl={item.imageUrl}
                    imageBlob={item.imageBlob}
                    className="size-9"
                  />
                  <span
                    className={`flex-1 font-medium ${
                      checked ? 'text-muted line-through' : 'text-ink'
                    }`}
                  >
                    {item.name}
                  </span>
                  <span
                    className={`text-xs text-muted ${checked ? 'line-through' : ''}`}
                  >
                    {formatAggregatedQuantities(item.quantities)}
                  </span>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={
                      checked ? `Uncheck ${item.name}` : `Check off ${item.name}`
                    }
                    onClick={() => void toggleItem(item.ingredientId)}
                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      checked
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-surface text-transparent hover:border-primary/60'
                    }`}
                  >
                    <Check className="size-4 stroke-[2.5]" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        )
      ) : null}
    </div>
  )
}
