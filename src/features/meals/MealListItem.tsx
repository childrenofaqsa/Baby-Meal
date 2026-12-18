import { Baby, Check, Heart, Pause } from 'lucide-react'
import { MediaThumb } from '@/components'
import type { Meal, MealLabel, Nutrient } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface MealListItemProps {
  meal: Meal
  selected: boolean
  onToggle: () => void
  onToggleFavorite?: () => void
  onEditName?: () => void
  showCheckbox?: boolean
  showLabels?: boolean
  labels?: MealLabel[]
  nutrients?: Nutrient[]
}

export function MealListItem({
  meal,
  selected,
  onToggle,
  onToggleFavorite,
  onEditName,
  showCheckbox = true,
  showLabels = true,
  labels = [],
  nutrients = [],
}: MealListItemProps) {
  const src = useMediaUrl(meal.imageUrl, meal.imageBlob)
  const paused = meal.paused ?? false

  return (
    <div
      className={[
        'flex w-full items-center gap-3 rounded-2xl bg-surface px-3 py-3 shadow-sm',
        paused ? 'opacity-70' : '',
      ].join(' ')}
    >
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

      <div className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <button type="button" onClick={onToggle} className="relative shrink-0">
          <MediaThumb src={src} className="size-14 rounded-full bg-lilac text-primary" />
          {paused ? (
            <span className="absolute -left-0.5 -top-0.5 rounded-full bg-surface p-0.5 text-muted shadow-sm">
              <Pause className="size-3" aria-label="Paused" />
            </span>
          ) : null}
        </button>

        <span className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => (onEditName ? onEditName() : onToggle())}
            className="flex w-full items-center gap-1 truncate text-left text-base font-bold text-ink hover:text-primary"
          >
            {meal.name}
            {meal.babyFavorite ? (
              <Baby className="size-3.5 shrink-0 text-primary" aria-label="Baby favorite" />
            ) : null}
          </button>
          {showLabels && (meal.isCustom || labels.length > 0 || nutrients.length > 0) ? (
            <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
              {meal.isCustom ? <span>Custom</span> : null}
              {labels.map((label) => (
                <span
                  key={label.id}
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: label.color }}
                >
                  {label.name}
                </span>
              ))}
              {nutrients.map((nutrient) => (
                <span
                  key={nutrient.id}
                  className="rounded-full border border-border bg-lilac-soft px-2 py-0.5 text-[10px] font-semibold text-ink"
                >
                  {nutrient.name}
                </span>
              ))}
            </span>
          ) : null}
        </span>
      </div>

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
