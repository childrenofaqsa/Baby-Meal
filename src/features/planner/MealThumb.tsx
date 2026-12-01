import { UtensilsCrossed } from 'lucide-react'
import { useBlobUrl } from './useBlobUrl'

interface MealThumbProps {
  name: string
  imageUrl?: string
  imageBlob?: Blob
  className?: string
}

export function MealThumb({
  name,
  imageUrl,
  imageBlob,
  className = 'size-14',
}: MealThumbProps) {
  const blobUrl = useBlobUrl(imageBlob)
  const src = blobUrl ?? imageUrl

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-lilac text-primary ${className}`}
    >
      {src ? (
        <img src={src} alt={name} className="size-full object-cover" />
      ) : (
        <UtensilsCrossed className="size-5" aria-hidden />
      )}
    </span>
  )
}
