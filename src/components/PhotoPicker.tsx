import { useRef, type ChangeEvent } from 'react'
import { Camera, ImagePlus } from 'lucide-react'

interface PhotoPickerProps {
  label?: string
  previewUrl?: string | null
  onPick: (file: File) => void
  className?: string
}

export function PhotoPicker({
  label = 'Add photo',
  previewUrl,
  onPick,
  className = '',
}: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) onPick(file)
    event.target.value = ''
  }

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-border bg-lilac-soft px-4 py-3 text-left text-sm font-medium text-ink hover:bg-lilac"
      >
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-lilac text-primary">
          {previewUrl ? (
            <img src={previewUrl} alt="" className="size-full object-cover" />
          ) : (
            <Camera className="size-5" />
          )}
        </span>
        <span className="flex-1">{label}</span>
        <ImagePlus className="size-5 text-primary" />
      </button>
    </div>
  )
}
