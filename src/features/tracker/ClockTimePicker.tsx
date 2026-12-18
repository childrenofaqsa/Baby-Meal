import { useRef, useState } from 'react'
import { Clock, Minus, Plus } from 'lucide-react'
import { format } from 'date-fns'

type ClockMode = 'hour' | 'minute'
type Meridiem = 'AM' | 'PM'

export interface ClockTimePickerProps {
  /** 24-hour time string in "HH:mm" format. */
  value: string
  onChange: (value: string) => void
  /** Whether the analog clock dial starts expanded. Defaults to false. */
  defaultOpen?: boolean
}

const DIAL_SIZE = 224
const CENTER = DIAL_SIZE / 2
const LABEL_RADIUS = 84

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const
const MINUTES_5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const

export function parseTimeHHmm(value: string): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!match) {
    const now = new Date()
    return { hours: now.getHours(), minutes: now.getMinutes() }
  }
  const hours = Math.min(23, Math.max(0, Number(match[1])))
  const minutes = Math.min(59, Math.max(0, Number(match[2])))
  return { hours, minutes }
}

export function formatTimeHHmm(hours: number, minutes: number): string {
  const h = ((hours % 24) + 24) % 24
  const m = ((minutes % 60) + 60) % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function to12Hour(hours24: number): { hour12: number; period: Meridiem } {
  const period: Meridiem = hours24 >= 12 ? 'PM' : 'AM'
  const mod = hours24 % 12
  return { hour12: mod === 0 ? 12 : mod, period }
}

export function to24Hour(hour12: number, period: Meridiem): number {
  const normalized = hour12 % 12
  return period === 'PM' ? normalized + 12 : normalized
}

export function formatDisplayTime12h(value: string): string {
  const { hours, minutes } = parseTimeHHmm(value)
  const { hour12, period } = to12Hour(hours)
  return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`
}

function polarToCartesian(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: CENTER + radius * Math.cos(rad),
    y: CENTER + radius * Math.sin(rad),
  }
}

export function ClockTimePicker({
  value,
  onChange,
  defaultOpen = false,
}: ClockTimePickerProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [mode, setMode] = useState<ClockMode>('hour')
  const dialRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<{
    active: boolean
    moved: boolean
    startX: number
    startY: number
    startedOnButton: boolean
  }>({ active: false, moved: false, startX: 0, startY: 0, startedOnButton: false })

  const { hours, minutes } = parseTimeHHmm(value)
  const { hour12, period } = to12Hour(hours)

  const setHour12 = (nextHour12: number) => {
    onChange(formatTimeHHmm(to24Hour(nextHour12, period), minutes))
  }

  const setMinutes = (nextMinutes: number) => {
    onChange(formatTimeHHmm(hours, nextMinutes))
  }

  const setPeriod = (nextPeriod: Meridiem) => {
    onChange(formatTimeHHmm(to24Hour(hour12, nextPeriod), minutes))
  }

  const nudgeMinute = (delta: number) => {
    const total = (hours * 60 + minutes + delta + 24 * 60) % (24 * 60)
    onChange(formatTimeHHmm(Math.floor(total / 60), total % 60))
  }

  const setNow = () => {
    onChange(format(new Date(), 'HH:mm'))
  }

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const dial = dialRef.current
    if (!dial) return
    const rect = dial.getBoundingClientRect()
    const dx = clientX - (rect.left + rect.width / 2)
    const dy = clientY - (rect.top + rect.height / 2)
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    const normDeg = ((deg % 360) + 360) % 360

    if (mode === 'hour') {
      const idx = Math.round(normDeg / 30) % 12
      const nextHour12 = idx === 0 ? 12 : idx
      setHour12(nextHour12)
    } else {
      const nextMin = Math.round(normDeg / 6) % 60
      setMinutes(nextMin)
    }
  }

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const startedOnButton = Boolean((e.target as HTMLElement).closest('button'))
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startedOnButton,
    }
    if (!startedOnButton) {
      updateFromClientPoint(e.clientX, e.clientY)
    }
  }

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY)
    if (!state.moved && dist > 4) {
      state.moved = true
    }
    if (state.moved || !state.startedOnButton) {
      updateFromClientPoint(e.clientX, e.clientY)
    }
  }

  const handleDialPointerUp = () => {
    const state = dragStateRef.current
    if (!state.active) return
    const shouldAdvanceToMinute = mode === 'hour' && (state.moved || !state.startedOnButton)
    dragStateRef.current = {
      active: false,
      moved: false,
      startX: 0,
      startY: 0,
      startedOnButton: false,
    }
    if (shouldAdvanceToMinute) {
      setMode('minute')
    }
  }

  const handAngle = mode === 'hour' ? (hour12 % 12) * 30 : minutes * 6
  const handTip = polarToCartesian(handAngle, LABEL_RADIUS)
  const isMinuteOnFiveMark = minutes % 5 === 0

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-lilac-soft px-4 py-2.5">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v)
            setMode('hour')
          }}
          aria-expanded={open}
          aria-label="Toggle clock time picker"
          className="flex flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lilac text-primary">
            <Clock className="size-4" />
          </span>
          <span className="text-base font-bold tabular-nums text-ink">
            {formatDisplayTime12h(value)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v)
            setMode('hour')
          }}
          className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-xs hover:bg-lilac"
        >
          {open ? 'Done' : 'Change'}
        </button>
      </div>

      {open ? (
        <div
          className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-lilac-soft/70 p-3.5"
          role="group"
          aria-label="Clock time picker"
        >
          {/* Digital readout + AM/PM toggle */}
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMode('hour')}
                aria-pressed={mode === 'hour'}
                aria-label="Select hour"
                className={[
                  'rounded-xl px-3 py-1.5 text-2xl font-bold tabular-nums transition-colors',
                  mode === 'hour'
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-surface text-ink hover:bg-lilac',
                ].join(' ')}
              >
                {String(hour12).padStart(2, '0')}
              </button>
              <span className="text-2xl font-bold text-muted">:</span>
              <button
                type="button"
                onClick={() => setMode('minute')}
                aria-pressed={mode === 'minute'}
                aria-label="Select minute"
                className={[
                  'rounded-xl px-3 py-1.5 text-2xl font-bold tabular-nums transition-colors',
                  mode === 'minute'
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-surface text-ink hover:bg-lilac',
                ].join(' ')}
              >
                {String(minutes).padStart(2, '0')}
              </button>
            </div>

            <div className="flex overflow-hidden rounded-xl border border-border bg-surface p-0.5">
              {(['AM', 'PM'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  aria-pressed={period === p}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-bold transition-colors',
                    period === p
                      ? 'bg-primary text-white'
                      : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Analog clock face */}
          <div
            ref={dialRef}
            onPointerDown={handleDialPointerDown}
            onPointerMove={handleDialPointerMove}
            onPointerUp={handleDialPointerUp}
            onPointerCancel={handleDialPointerUp}
            style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
            className="relative touch-none select-none rounded-full bg-surface shadow-inner ring-1 ring-border"
            aria-label={mode === 'hour' ? 'Hour clock face' : 'Minute clock face'}
          >
            {/* Hand and center dot */}
            <svg
              width={DIAL_SIZE}
              height={DIAL_SIZE}
              viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              <line
                x1={CENTER}
                y1={CENTER}
                x2={handTip.x}
                y2={handTip.y}
                stroke="var(--color-primary)"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <circle cx={CENTER} cy={CENTER} r={4.5} fill="var(--color-primary)" />
              <circle
                cx={handTip.x}
                cy={handTip.y}
                r={mode === 'minute' && !isMinuteOnFiveMark ? 10 : 18}
                fill="var(--color-primary)"
                fillOpacity={mode === 'minute' && !isMinuteOnFiveMark ? 0.25 : 0.16}
              />
              {mode === 'minute' && !isMinuteOnFiveMark ? (
                <circle
                  cx={handTip.x}
                  cy={handTip.y}
                  r={4}
                  fill="var(--color-primary)"
                />
              ) : null}
            </svg>

            {mode === 'hour'
              ? HOURS_12.map((h, i) => {
                  const pos = polarToCartesian(i * 30, LABEL_RADIUS)
                  const selected = hour12 === h
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => {
                        setHour12(h)
                        setMode('minute')
                      }}
                      aria-label={`${h} o'clock`}
                      aria-pressed={selected}
                      style={{
                        left: pos.x,
                        top: pos.y,
                      }}
                      className={[
                        'absolute flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors',
                        selected
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-ink hover:bg-lilac',
                      ].join(' ')}
                    >
                      {h}
                    </button>
                  )
                })
              : MINUTES_5.map((m, i) => {
                  const pos = polarToCartesian(i * 30, LABEL_RADIUS)
                  const selected = minutes === m
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinutes(m)}
                      aria-label={`${String(m).padStart(2, '0')} minutes`}
                      aria-pressed={selected}
                      style={{
                        left: pos.x,
                        top: pos.y,
                      }}
                      className={[
                        'absolute flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors',
                        selected
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-ink hover:bg-lilac',
                      ].join(' ')}
                    >
                      {String(m).padStart(2, '0')}
                    </button>
                  )
                })}
          </div>

          {/* Fine-tune controls + Now */}
          <div className="flex w-full items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => nudgeMinute(-1)}
                aria-label="Subtract 1 minute"
                className="flex items-center gap-1 rounded-full bg-surface px-2.5 py-1.5 font-semibold text-ink shadow-xs hover:bg-lilac"
              >
                <Minus className="size-3" />
                1m
              </button>
              <button
                type="button"
                onClick={() => nudgeMinute(1)}
                aria-label="Add 1 minute"
                className="flex items-center gap-1 rounded-full bg-surface px-2.5 py-1.5 font-semibold text-ink shadow-xs hover:bg-lilac"
              >
                <Plus className="size-3" />
                1m
              </button>
            </div>

            <button
              type="button"
              onClick={setNow}
              className="rounded-full bg-surface px-3 py-1.5 font-semibold text-primary shadow-xs hover:bg-lilac"
            >
              Now
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
