import { ChevronDown, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import {
  formatAggregatedQuantities,
  type AggregatedIngredient,
} from '@/lib/aggregateIngredients'
import { MealThumb } from './MealThumb'

interface IngredientTotalsListProps {
  title: string
  items: AggregatedIngredient[]
  defaultOpen?: boolean
}

export function IngredientTotalsList({
  title,
  items,
  defaultOpen = false,
}: IngredientTotalsListProps) {
  const [open, setOpen] = useState(defaultOpen)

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
        <span className="text-xs font-medium text-muted">{items.length}</span>
      </button>
      {open ? (
        items.length === 0 ? (
          <p className="px-3 pb-3 text-xs text-muted">No ingredients yet.</p>
        ) : (
          <ul className="space-y-2 px-3 pb-3">
            {items.map((item) => (
              <li key={item.ingredientId} className="flex items-center gap-2 text-sm">
                <MealThumb
                  name={item.name}
                  imageUrl={item.imageUrl}
                  imageBlob={item.imageBlob}
                  className="size-9"
                />
                <span className="flex-1 font-medium text-ink">{item.name}</span>
                <span className="text-xs text-muted">
                  {formatAggregatedQuantities(item.quantities)}
                </span>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  )
}
