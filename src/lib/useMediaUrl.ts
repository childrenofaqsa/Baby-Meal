import { useEffect, useMemo } from 'react'

/** Prefer blob object URL when present; revoke on change/unmount. */
export function useMediaUrl(imageUrl?: string, imageBlob?: Blob): string | undefined {
  const blobUrl = useMemo(
    () => (imageBlob ? URL.createObjectURL(imageBlob) : undefined),
    [imageBlob],
  )

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [blobUrl])

  return blobUrl ?? imageUrl
}
