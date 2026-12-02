import { Carrot, ChevronDown, ChevronUp, Heart, Pause } from 'lucide-react'
import { MediaThumb } from '@/components'
import type { Ingredient } from '@/db'
import { db } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface IngredientCardProps {
  ingredient: Ingredient
  selected: boolean
  reorderMode: boolean
  onToggleSelect: () => void
  onToggleFavorite: () => void
  onEdit?: () => void
}

export function IngredientCard({
  ingredient,
  selected,
  reorderMode,
  onToggleSelect,
  onToggleFavorite,
  onEdit,
}: IngredientCardProps) {
  const src = useMediaUrl(ingredient.imageUrl, ingredient.imageBlob)
  const minimized = ingredient.minimized

  const toggleMinimized = async (event: React.MouseEvent) => {
    event.stopPropagation()
    await db.ingredients.update(ingredient.id, { minimized: !ingredient.minimized })
  }

  return (
    <div
      className={[
        'relative flex flex-col items-center gap-1.5 rounded-2xl bg-surface p-2 shadow-sm transition ring-offset-2',
        selected ? 'ring-2 ring-primary' : 'ring-0',
        reorderMode ? 'cursor-grab active:cursor-grabbing' : '',
        ingredient.paused ? 'opacity-70' : '',
      ].join(' ')}
    >
      <div className="absolute right-1.5 top-1.5 z-10 flex gap-0.5">
        <button
          type="button"
          aria-label={minimized ? 'Expand card' : 'Minimize card'}
          onClick={(event) => void toggleMinimized(event)}
          className="rounded-full bg-surface/90 p-1 text-muted shadow-sm"
        >
          {minimized ? <ChevronDown className="size-3.5" /> : <ChevronUp className="size-3.5" />}
        </button>
        <button
          type="button"
          aria-label={ingredient.favorite ? 'Unfavorite' : 'Favorite'}
          onClick={(event) => {
            event.stopPropagation()
            onToggleFavorite()
          }}
          className="rounded-full bg-surface/90 p-1 text-muted shadow-sm"
        >
          <Heart
            className={`size-3.5 ${ingredient.favorite ? 'fill-primary text-primary' : ''}`}
          />
        </button>
      </div>

      {ingredient.paused ? (
        <span className="absolute left-1.5 top-1.5 z-10 rounded-full bg-surface/90 p-1 text-muted shadow-sm">
          <Pause className="size-3" aria-label="Paused" />
        </span>
      ) : null}

      <button
        type="button"
        disabled={reorderMode}
        onClick={onToggleSelect}
        onDoubleClick={() => onEdit?.()}
        className="flex w-full flex-col items-center gap-1.5 disabled:pointer-events-none"
        aria-pressed={selected}
      >
        {!minimized ? (
          <MediaThumb
            src={src}
            className="size-[4.5rem] rounded-2xl bg-lilac-soft text-primary"
            imgClassName="size-full object-contain p-1"
            icon={Carrot}
            iconClassName="size-6"
          />
        ) : null}
        <span className="line-clamp-2 min-h-[2.5rem] text-center text-xs font-semibold leading-snug text-ink">
          {ingredient.name}
        </span>
      </button>

      {onEdit && !reorderMode ? (
        <button
          type="button"
          onClick={onEdit}
          className="text-[10px] font-semibold text-primary"
        >
          Edit
        </button>
      ) : null}
    </div>
  )
}
