import { differenceInMinutes, format } from 'date-fns'
import type { MealStatus } from '@/db'

export interface CountdownInfo {
  label: string
  overdue: boolean
  absolute: string
}

interface CountdownOptions {
  status?: MealStatus
  servedAt?: string | null
}

export function getCountdown(
  serveAt: string | Date,
  now: Date,
  options?: CountdownOptions,
): CountdownInfo {
  const target = typeof serveAt === 'string' ? new Date(serveAt) : serveAt
  const absolute = Number.isNaN(target.getTime()) ? '—' : format(target, 'h:mm a')

  if (options?.status === 'fed') {
    const served = options.servedAt ? new Date(options.servedAt) : null
    const label =
      served && !Number.isNaN(served.getTime())
        ? `Served ${format(served, 'h:mm a')}`
        : 'Served'
    return { label, overdue: false, absolute }
  }

  if (options?.status === 'discarded') {
    return { label: 'Discarded', overdue: false, absolute }
  }

  if (Number.isNaN(target.getTime())) {
    return { label: '—', overdue: false, absolute: '—' }
  }

  const minutes = differenceInMinutes(target, now)
  const base = buildCountdown(minutes, absolute)

  if (options?.status === 'feeding' && base.overdue) {
    return { label: 'Serving', overdue: false, absolute }
  }

  return base
}

function buildCountdown(minutes: number, absolute: string): CountdownInfo {
  if (minutes === 0) {
    return { label: 'Now', overdue: false, absolute }
  }

  if (minutes > 0) {
    return { label: `in ${formatDuration(minutes)}`, overdue: false, absolute }
  }

  return { label: `overdue ${formatDuration(-minutes)}`, overdue: true, absolute }
}

function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours <= 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}
