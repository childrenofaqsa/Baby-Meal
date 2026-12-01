import type { Category } from '@/db'

interface CategoryChipsProps {
  categories: Category[]
  activeId: string | 'all'
  onChange: (id: string | 'all') => void
}

export function CategoryChips({ categories, activeId, onChange }: CategoryChipsProps) {
  const chips: { id: string | 'all'; name: string }[] = [
    { id: 'all', name: 'All' },
    ...categories.map((c) => ({ id: c.id, name: c.name })),
  ]

  return (
    <div className="flex gap-2 overflow-x-auto px-4 pb-3 pt-1">
      {chips.map((chip) => {
        const active = chip.id === activeId
        return (
          <button
            key={chip.id}
            type="button"
            onClick={() => onChange(chip.id)}
            className={[
              'shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
              active
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-ink hover:bg-lilac',
            ].join(' ')}
          >
            {chip.name}
          </button>
        )
      })}
    </div>
  )
}
