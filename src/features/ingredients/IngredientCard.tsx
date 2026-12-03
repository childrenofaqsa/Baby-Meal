import { Carrot, Pause } from 'lucide-react'
import { MediaThumb } from '@/components'
import type { Ingredient } from '@/db'
import { useMediaUrl } from '@/lib/useMediaUrl'

interface IngredientCardProps {
  ingredient: Ingredient
  selected: boolean
  reorderMode: boolean
  imageSizeRem: number
  onToggleSelect: () => void
  onEdit?: () => void
}

export function IngredientCard({
  ingredient,
  selected,
  reorderMode,
  imageSizeRem,
  onToggleSelect,
  onEdit,
}: IngredientCardProps) {
  const src = useMediaUrl(ingredient.imageUrl, ingredient.imageBlob)

  return (
    <div
      className={[
        'relative flex flex-col items-center gap-1 rounded-2xl bg-surface p-1.5 shadow-sm transition ring-offset-2',
        selected ? 'ring-2 ring-primary' : 'ring-0',
        reorderMode ? 'cursor-grab active:cursor-grabbing' : '',
        ingredient.paused ? 'opacity-70' : '',
      ].join(' ')}
    >
      {ingredient.paused ? (
        <span className="absolute left-1.5 top-1.5 z-10 rounded-full bg-surface/90 p-1 text-muted shadow-sm">
          <Pause className="size-3" aria-label="Paused" />
        </span>
      ) : null}

      <button
        type="button"
        disabled={reorderMode}
        onClick={onToggleSelect}
        onDoubleClick={() => {
          if (reorderMode) onEdit?.()
        }}
        className="flex w-full flex-col items-center gap-1 disabled:pointer-events-none"
        aria-pressed={selected}
      >
        <MediaThumb
          src={src}
          className="rounded-2xl bg-lilac-soft text-primary"
          style={{ width: `${imageSizeRem}rem`, height: `${imageSizeRem}rem` }}
          imgClassName="size-full object-contain p-0.5"
          icon={Carrot}
          iconClassName="size-7"
        />
        <span className="line-clamp-2 min-h-[2.25rem] w-full px-0.5 text-center text-xs font-semibold leading-snug text-ink">
          {ingredient.name}
        </span>
      </button>

      {onEdit && reorderMode ? (
        <button
          type="button"
          onClick={onEdit}
          className="pb-0.5 text-[10px] font-semibold text-primary"
        >
          Edit
        </button>
      ) : null}
    </div>
  )
}
