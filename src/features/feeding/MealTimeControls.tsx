import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { format } from 'date-fns'
import { Check, Clock, ImagePlus, Trash2, Utensils, X } from 'lucide-react'
import type { MealTimeLog, MealTimeStatus } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import {
  addMealTimePhotos,
  pressMealTimeStatus,
  removeMealTimePhoto,
  type SlotItem,
  uncheckMealTimeStatus,
  updateMealTimeNote,
} from './mealTimeLog'

const LONG_PRESS_MS = 450

const STATUS_OPTIONS: {
  value: MealTimeStatus
  label: string
  shortLabel: string
  activeClass: string
  checkedClass: string
}[] = [
  {
    value: 'being_fed',
    label: 'Being fed',
    shortLabel: 'Being fed',
    activeClass: 'border-primary bg-primary text-white shadow-sm',
    checkedClass: 'border-primary/40 bg-lilac text-primary',
  },
  {
    value: 'feeding_completed',
    label: 'Feeding completed',
    shortLabel: 'Completed',
    activeClass: 'border-success bg-success text-white shadow-sm',
    checkedClass: 'border-success/40 bg-green-50 text-success',
  },
  {
    value: 'discarded',
    label: 'Discarded',
    shortLabel: 'Discarded',
    activeClass: 'border-danger bg-danger text-white shadow-sm',
    checkedClass: 'border-danger/40 bg-red-50 text-danger',
  },
]

const STATUS_LABELS: Record<MealTimeStatus, string> = {
  being_fed: 'Being fed',
  feeding_completed: 'Feeding completed',
  discarded: 'Discarded',
}

function formatTime(iso: string): string {
  try {
    return format(new Date(iso), 'HH:mm')
  } catch {
    return ''
  }
}

interface MealTimeControlsProps {
  date: string
  slotId: string
  items: SlotItem[]
  log?: MealTimeLog
}

export function MealTimeControls({ date, slotId, items, log }: MealTimeControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [historyExpanded, setHistoryExpanded] = useState(false)

  const [noteDraft, setNoteDraft] = useState(log?.note ?? '')
  const isNoteFocusedRef = useRef(false)
  const noteDebounceRef = useRef<number | null>(null)
  const latestNoteRef = useRef(noteDraft)
  latestNoteRef.current = noteDraft

  useEffect(() => {
    if (!isNoteFocusedRef.current) {
      setNoteDraft(log?.note ?? '')
    }
  }, [log?.note, date, slotId])

  useEffect(() => {
    return () => {
      if (noteDebounceRef.current !== null) {
        window.clearTimeout(noteDebounceRef.current)
      }
    }
  }, [])

  const scheduleNoteSave = (value: string) => {
    if (noteDebounceRef.current !== null) {
      window.clearTimeout(noteDebounceRef.current)
    }
    noteDebounceRef.current = window.setTimeout(() => {
      noteDebounceRef.current = null
      void updateMealTimeNote(date, slotId, value.trim())
    }, 500)
  }

  const flushNoteSave = () => {
    if (noteDebounceRef.current !== null) {
      window.clearTimeout(noteDebounceRef.current)
      noteDebounceRef.current = null
    }
    const trimmed = latestNoteRef.current.trim()
    if (trimmed !== (log?.note ?? '')) {
      void updateMealTimeNote(date, slotId, trimmed)
    }
  }

  const handlePhotoFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return

    setUploading(true)
    setPhotoError(null)
    try {
      const compressed: Blob[] = []
      for (const file of files) {
        compressed.push(await compressImage(file))
      }
      await addMealTimePhotos(date, slotId, compressed)
    } catch {
      setPhotoError('Could not process one or more images.')
    } finally {
      setUploading(false)
    }
  }

  const statusTimes = log?.statusTimes ?? {}
  const statusHistory = log?.statusHistory ?? []
  const photos = log?.photos ?? []
  const hasAnyPressed =
    Boolean(log?.status) || Object.values(statusTimes).some((t) => Boolean(t))

  const visibleHistory = historyExpanded ? statusHistory : statusHistory.slice(-3)

  return (
    <div className="space-y-3 rounded-2xl bg-surface p-3 shadow-sm">
      {/* 1. Mealtime status row */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 gap-2">
          {STATUS_OPTIONS.map((option) => {
            const recordedAt = statusTimes[option.value]
            const isActive = log?.status === option.value
            const isPressed = isActive || Boolean(recordedAt)
            return (
              <StatusButton
                key={option.value}
                option={option}
                isActive={isActive}
                isPressed={isPressed}
                recordedAt={recordedAt}
                onPress={() => void pressMealTimeStatus(date, slotId, option.value, items)}
                onLongPressUncheck={() =>
                  void uncheckMealTimeStatus(date, slotId, option.value, items)
                }
              />
            )
          })}
        </div>

        {hasAnyPressed ? (
          <p className="text-[11px] text-muted">Long press a checked status to uncheck</p>
        ) : null}

        {statusHistory.length > 0 ? (
          <div className="rounded-xl bg-lilac-soft/70 px-2.5 py-1.5 text-[11px] text-muted">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Clock className="size-3 shrink-0 text-primary" />
              {visibleHistory.map((entry, idx) => (
                <span key={`${entry.status}-${entry.at}-${idx}`} className="inline-flex items-center gap-1">
                  {idx > 0 ? <span className="opacity-50">→</span> : null}
                  <span className="font-medium text-ink">{STATUS_LABELS[entry.status]}</span>
                  <span>{formatTime(entry.at)}</span>
                </span>
              ))}
              {statusHistory.length > 3 ? (
                <button
                  type="button"
                  onClick={() => setHistoryExpanded((v) => !v)}
                  className="ml-auto font-semibold text-primary underline"
                >
                  {historyExpanded ? 'Less' : `All (${statusHistory.length})`}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Multi-image upload section */}
      <div className="space-y-2 border-t border-border/60 pt-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void handlePhotoFiles(e)}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted">
            Photos{photos.length > 0 ? ` (${photos.length})` : ''}
          </span>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-primary/50 bg-lilac-soft px-3 py-1.5 text-xs font-semibold text-primary hover:bg-lilac disabled:opacity-60"
          >
            <ImagePlus className="size-3.5" />
            {uploading
              ? 'Uploading…'
              : photos.length > 0
                ? 'Add more photos'
                : 'Add photos'}
          </button>
        </div>

        {photoError ? <p className="text-xs text-danger">{photoError}</p> : null}

        {photos.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.map((blob, index) => (
              <PhotoThumb
                key={`${index}-${blob.size}-${blob.type}`}
                blob={blob}
                onRemove={() => void removeMealTimePhoto(date, slotId, index)}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* 3. Mealtime note space */}
      <label className="block border-t border-border/60 pt-3">
        <span className="mb-1 block text-xs font-medium text-muted">Note</span>
        <textarea
          value={noteDraft}
          rows={2}
          placeholder="Add a note for this mealtime…"
          onFocus={() => {
            isNoteFocusedRef.current = true
          }}
          onChange={(event) => {
            const val = event.target.value
            setNoteDraft(val)
            scheduleNoteSave(val)
          }}
          onBlur={() => {
            isNoteFocusedRef.current = false
            flushNoteSave()
          }}
          className="w-full resize-none rounded-xl border border-border bg-lilac-soft px-3 py-2 text-sm text-ink outline-none focus:border-primary"
        />
      </label>
    </div>
  )
}

function StatusButton({
  option,
  isActive,
  isPressed,
  recordedAt,
  onPress,
  onLongPressUncheck,
}: {
  option: (typeof STATUS_OPTIONS)[number]
  isActive: boolean
  isPressed: boolean
  recordedAt?: string
  onPress: () => void
  onLongPressUncheck: () => void
}) {
  const timerRef = useRef<number | null>(null)
  const longPressTriggeredRef = useRef(false)

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => clearTimer, [])

  const handlePointerDown = () => {
    longPressTriggeredRef.current = false
    clearTimer()
    if (!isPressed) return
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      longPressTriggeredRef.current = true
      onLongPressUncheck()
    }, LONG_PRESS_MS)
  }

  const handleClick = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false
      return
    }
    onPress()
  }

  const Icon =
    option.value === 'being_fed'
      ? Utensils
      : option.value === 'feeding_completed'
        ? Check
        : Trash2

  return (
    <button
      type="button"
      aria-pressed={isPressed}
      onPointerDown={handlePointerDown}
      onPointerUp={clearTimer}
      onPointerLeave={clearTimer}
      onPointerCancel={clearTimer}
      onClick={handleClick}
      onContextMenu={(event) => {
        event.preventDefault()
        clearTimer()
        if (isPressed) {
          longPressTriggeredRef.current = false
          onLongPressUncheck()
        }
      }}
      className={[
        'flex select-none flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2 text-center transition-colors',
        isActive
          ? option.activeClass
          : isPressed
            ? option.checkedClass
            : 'border-border bg-lilac-soft/60 text-ink hover:bg-lilac-soft',
      ].join(' ')}
      title={isPressed ? 'Long press to uncheck' : undefined}
    >
      <span className="flex items-center gap-1 text-xs font-semibold leading-tight">
        <Icon className="size-3.5 shrink-0" />
        <span>{option.label}</span>
      </span>
      {recordedAt ? (
        <span
          className={[
            'text-[10px] font-medium tabular-nums',
            isActive ? 'text-white/90' : 'opacity-80',
          ].join(' ')}
        >
          {formatTime(recordedAt)}
        </span>
      ) : null}
    </button>
  )
}

function PhotoThumb({ blob, onRemove }: { blob: Blob; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [blob])

  return (
    <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-lilac-soft">
      {url ? (
        <img src={url} alt="Mealtime photo" className="size-full object-cover" />
      ) : null}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove photo"
        className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-ink/70 text-white hover:bg-ink"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}
