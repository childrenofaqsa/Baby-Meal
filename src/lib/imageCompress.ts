const DEFAULT_MAX_EDGE = 960
const DEFAULT_QUALITY = 0.82

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not load image'))
    }
    image.src = url
  })
}

/** Compress an uploaded image to WebP (falls back to JPEG) for IndexedDB storage. */
export async function compressImage(
  file: File,
  options?: { maxEdge?: number; quality?: number },
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File is not an image')
  }

  // Small files under ~200KB can stay as-is when already web-friendly.
  if (file.size < 200_000 && (file.type === 'image/webp' || file.type === 'image/jpeg')) {
    return file
  }

  const maxEdge = options?.maxEdge ?? DEFAULT_MAX_EDGE
  const quality = options?.quality ?? DEFAULT_QUALITY
  const image = await loadImage(file)

  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not supported')
  ctx.drawImage(image, 0, 0, width, height)

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', quality)
  })

  if (blob) return blob

  const jpeg = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', quality)
  })
  if (!jpeg) throw new Error('Image compression failed')
  return jpeg
}
