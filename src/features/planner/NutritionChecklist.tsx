import { Check, Circle } from 'lucide-react'
import type { CategoryCoverage } from '@/lib/nutritionCoverage'

interface NutritionChecklistProps {
  coverage: CategoryCoverage[]
}

export function NutritionChecklist({ coverage }: NutritionChecklistProps) {
  return (
    <section className="mx-4 rounded-2xl bg-surface p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-bold text-ink">Daily nutrition</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {coverage.map((item) => (
          <li
            key={item.categoryId}
            className="flex items-center gap-2 rounded-xl bg-lilac-soft px-2.5 py-2 text-xs font-medium text-ink"
          >
            {item.covered ? (
              <span className="flex size-5 items-center justify-center rounded-full bg-success text-white">
                <Check className="size-3.5" strokeWidth={3} aria-hidden />
              </span>
            ) : (
              <span className="flex size-5 items-center justify-center text-muted">
                <Circle className="size-4" aria-hidden />
              </span>
            )}
            <span className={item.covered ? '' : 'text-muted'}>{item.name}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
