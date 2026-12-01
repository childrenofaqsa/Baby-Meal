import { addDays, format, isSameDay, parseISO, startOfDay } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface DateStripProps {
  value: string
  onChange: (date: string) => void
  /** How many days before/after the selected day to show. */
  radius?: number
}

export function DateStrip({ value, onChange, radius = 3 }: DateStripProps) {
  const selected = startOfDay(parseISO(value))
  const days = Array.from({ length: radius * 2 + 1 }, (_, index) =>
    addDays(selected, index - radius),
  )

  const shift = (delta: number) => {
    onChange(format(addDays(selected, delta), 'yyyy-MM-dd'))
  }

  return (
    <div className="flex items-center gap-1 px-2 py-3">
      <button
        type="button"
        onClick={() => shift(-1)}
        className="rounded-full p-2 text-primary hover:bg-lilac"
        aria-label="Previous day"
      >
        <ChevronLeft className="size-5" />
      </button>
      <div className="flex flex-1 justify-between gap-1 overflow-x-auto">
        {days.map((day) => {
          const iso = format(day, 'yyyy-MM-dd')
          const active = isSameDay(day, selected)
          const isToday = isSameDay(day, new Date())
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onChange(iso)}
              className={`flex min-w-[3rem] flex-col items-center rounded-2xl px-2 py-2 text-xs transition ${
                active
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface text-ink hover:bg-lilac'
              }`}
            >
              <span className={active ? 'text-white/80' : 'text-muted'}>
                {format(day, 'EEE')}
              </span>
              <span className="text-base font-bold">{format(day, 'd')}</span>
              {isToday && !active ? (
                <span className="mt-0.5 size-1 rounded-full bg-primary" />
              ) : (
                <span className="mt-0.5 size-1" />
              )}
            </button>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => shift(1)}
        className="rounded-full p-2 text-primary hover:bg-lilac"
        aria-label="Next day"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}
