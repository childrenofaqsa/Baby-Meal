import { MediaThumb } from '@/components'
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
    <MediaThumb
      src={src}
      alt={name}
      className={`rounded-full bg-lilac text-primary ${className}`}
    />
  )
}
