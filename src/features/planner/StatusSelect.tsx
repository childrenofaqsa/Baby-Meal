import type { MealStatus } from '@/db'
import { StatusChip } from '@/components'

const ALL_STATUSES: MealStatus[] = [
  'will_make',
  'cooking',
  'cooked',
  'feeding',
  'fed',
  'discarded',
]

/** Planner cook workflow — feeding statuses live on the Feeding tab. */
export const PLANNER_STATUSES: MealStatus[] = [
  'will_make',
  'cooking',
  'cooked',
  'discarded',
]

/** Feeding tab — being fed / fed (cooked chip still displays until changed). */
export const FEEDING_STATUSES: MealStatus[] = ['feeding', 'fed']

interface StatusSelectProps {
  value: MealStatus
  onChange: (status: MealStatus) => void
  /** Limit which statuses appear (e.g. feeding tab). */
  options?: MealStatus[]
  className?: string
}

export function StatusSelect({
  value,
  onChange,
  options = ALL_STATUSES,
  className = '',
}: StatusSelectProps) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {options.map((status) => {
        const active = status === value
        return (
          <button
            key={status}
            type="button"
            onClick={() => onChange(status)}
            className={`rounded-full transition ring-offset-1 ${
              active ? 'ring-2 ring-primary' : 'opacity-70 hover:opacity-100'
            }`}
            aria-pressed={active}
          >
            <StatusChip status={status} />
          </button>
        )
      })}
    </div>
  )
}

export { ALL_STATUSES }
