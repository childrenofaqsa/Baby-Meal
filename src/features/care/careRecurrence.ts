import type { CareRecurrence, WeekDay } from '@/db'

export const WEEK_DAY_OPTIONS: { value: WeekDay; short: string; label: string }[] = [
  { value: 0, short: 'S', label: 'Sunday' },
  { value: 1, short: 'M', label: 'Monday' },
  { value: 2, short: 'T', label: 'Tuesday' },
  { value: 3, short: 'W', label: 'Wednesday' },
  { value: 4, short: 'T', label: 'Thursday' },
  { value: 5, short: 'F', label: 'Friday' },
  { value: 6, short: 'S', label: 'Saturday' },
]

const WEEK_DAY_SHORT: Record<WeekDay, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
}

export interface CareRecurrenceFields {
  recurrence: CareRecurrence
  weekDays?: WeekDay[] | null
}

/** Whether a care item is due on the given local calendar day. */
export function isDueOn(item: CareRecurrenceFields, date: Date): boolean {
  if (item.recurrence === 'weekdays') {
    const d = date.getDay()
    return d >= 1 && d <= 5
  }
  if (item.recurrence === 'weekly') {
    const days = item.weekDays
    // Empty/missing = every day (legacy weekly items before weekday picker).
    if (!days || days.length === 0) return true
    return days.includes(date.getDay() as WeekDay)
  }
  return true
}

export function formatRecurrenceLabel(item: CareRecurrenceFields): string {
  if (item.recurrence === 'daily') return 'Daily'
  if (item.recurrence === 'weekdays') return 'Weekdays'
  const days = item.weekDays ?? []
  if (days.length === 0) return 'Weekly'
  const ordered = [...days].sort((a, b) => a - b)
  return `Weekly · ${ordered.map((d) => WEEK_DAY_SHORT[d]).join(', ')}`
}

export function normalizeWeekDays(days: WeekDay[] | undefined | null): WeekDay[] {
  if (!days?.length) return []
  return [...new Set(days)].sort((a, b) => a - b) as WeekDay[]
}
