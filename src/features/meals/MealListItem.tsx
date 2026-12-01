import { Baby, Check, Heart } from 'lucide-react'
import type { Meal } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface MealListItemProps {
  meal: Meal
  selected: boolean
  onToggle: () => void
  onToggleFavorite?: () => void
  showCheckbox?: boolean
}

export function MealListItem({
  meal,
  selected,
  onToggle,
  onToggleFavorite,
  showCheckbox = true,
}: MealListItemProps) {
  const src = useMediaUrl(meal.imageUrl, meal.imageBlob)

  return (
    <div className="flex w-full items-center gap-3 rounded-2xl bg-surface px-3 py-3 shadow-sm">
      {showCheckbox ? (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={selected}
          aria-label={selected ? `Deselect ${meal.name}` : `Select ${meal.name}`}
          className={[
            'flex size-6 shrink-0 items-center justify-center rounded-full border-2',
            selected
              ? 'border-primary bg-primary text-white'
              : 'border-border bg-surface text-transparent',
          ].join(' ')}
        >
          <Check className="size-3.5 stroke-[3]" aria-hidden />
        </button>
      ) : null}

      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="size-14 shrink-0 overflow-hidden rounded-full bg-lilac">
          {src ? (
            <img src={src} alt="" className="size-full object-cover" loading="lazy" />
          ) : null}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold text-ink">{meal.name}</span>
          <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
            {meal.babyFavorite ? (
              <span className="inline-flex items-center gap-0.5 text-primary">
                <Baby className="size-3.5" />
                Baby fav
              </span>
            ) : null}
            {meal.isCustom ? <span>Custom</span> : null}
          </span>
        </span>
      </button>

      {onToggleFavorite ? (
        <button
          type="button"
          aria-label={meal.favorite ? 'Unfavorite meal' : 'Favorite meal'}
          onClick={onToggleFavorite}
          className="rounded-full p-2 text-muted hover:bg-lilac"
        >
          <Heart className={`size-4 ${meal.favorite ? 'fill-primary text-primary' : ''}`} />
        </button>
      ) : meal.favorite ? (
        <Heart className="size-4 shrink-0 fill-primary text-primary" aria-hidden />
      ) : null}
    </div>
  )
}
