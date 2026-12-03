import type { MealStatus } from '@/db'

const STATUS_LABELS: Record<MealStatus, string> = {
  will_make: 'Will make',
  cooking: 'Cooking',
  cooked: 'Cooked',
  feeding: 'Being fed',
  fed: 'Fed',
  discarded: 'Discarded',
}

const STATUS_STYLES: Record<MealStatus, string> = {
  will_make: 'bg-lilac text-primary',
  cooking: 'bg-amber-100 text-amber-700',
  cooked: 'bg-sky-100 text-sky-700',
  feeding: 'bg-orange-100 text-orange-700',
  fed: 'bg-green-100 text-green-700',
  discarded: 'bg-rose-100 text-rose-700',
}

interface StatusChipProps {
  status: MealStatus
  className?: string
}

export function StatusChip({ status, className = '' }: StatusChipProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]} ${className}`}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}
