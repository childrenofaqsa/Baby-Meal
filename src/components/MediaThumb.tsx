import { useEffect, useState, type ComponentType, type CSSProperties, type SVGProps } from 'react'
import { UtensilsCrossed } from 'lucide-react'

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { className?: string }>

interface MediaThumbProps {
  src?: string
  alt?: string
  className?: string
  style?: CSSProperties
  imgClassName?: string
  icon?: IconComponent
  iconClassName?: string
  loading?: 'lazy' | 'eager'
}

/** Round/rect media with loading fade and onError icon fallback. */
export function MediaThumb({
  src,
  alt = '',
  className = 'size-14 rounded-full bg-lilac text-primary',
  style,
  imgClassName = 'size-full object-cover',
  icon: Icon = UtensilsCrossed,
  iconClassName = 'size-5',
  loading = 'lazy',
}: MediaThumbProps) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setFailed(false)
    setLoaded(false)
  }, [src])

  const showImage = Boolean(src) && !failed

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ${className}`}
      style={style}
    >
      {showImage ? (
        <>
          {!loaded ? (
            <span
              className="absolute inset-0 animate-pulse bg-lilac/80"
              aria-hidden
            />
          ) : null}
          <img
            src={src}
            alt={alt}
            loading={loading}
            onLoad={() => setLoaded(true)}
            onError={() => {
              setFailed(true)
              setLoaded(false)
            }}
            className={`${imgClassName} transition-opacity duration-200 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <Icon className={iconClassName} aria-hidden />
      )}
    </span>
  )
}
