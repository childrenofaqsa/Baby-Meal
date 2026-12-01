import { Heart } from 'lucide-react'
import type { Ingredient } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface IngredientCardProps {
  ingredient: Ingredient
  selected: boolean
  reorderMode: boolean
  onToggleSelect: () => void
  onToggleFavorite: () => void
}

export function IngredientCard({
  ingredient,
  selected,
  reorderMode,
  onToggleSelect,
  onToggleFavorite,
}: IngredientCardProps) {
  const src = useMediaUrl(ingredient.imageUrl, ingredient.imageBlob)

  return (
    <div
      className={[
        'relative flex flex-col items-center gap-1.5 rounded-2xl bg-surface p-2 shadow-sm transition ring-offset-2',
        selected ? 'ring-2 ring-primary' : 'ring-0',
        reorderMode ? 'cursor-grab active:cursor-grabbing' : '',
      ].join(' ')}
    >
      <button
        type="button"
        aria-label={ingredient.favorite ? 'Unfavorite' : 'Favorite'}
        onClick={(event) => {
          event.stopPropagation()
          onToggleFavorite()
        }}
        className="absolute right-1.5 top-1.5 z-10 rounded-full bg-surface/90 p-1 text-muted shadow-sm"
      >
        <Heart
          className={`size-3.5 ${ingredient.favorite ? 'fill-primary text-primary' : ''}`}
        />
      </button>

      <button
        type="button"
        disabled={reorderMode}
        onClick={onToggleSelect}
        className="flex w-full flex-col items-center gap-1.5 disabled:pointer-events-none"
        aria-pressed={selected}
      >
        <span className="flex size-[4.5rem] items-center justify-center overflow-hidden rounded-2xl bg-lilac-soft">
          {src ? (
            <img src={src} alt="" className="size-full object-contain p-1" loading="lazy" />
          ) : (
            <span className="text-xs text-muted">No image</span>
          )}
        </span>
        <span className="line-clamp-2 min-h-[2.5rem] text-center text-xs font-semibold leading-snug text-ink">
          {ingredient.name}
        </span>
      </button>
    </div>
  )
}
