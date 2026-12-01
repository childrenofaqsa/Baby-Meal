import { differenceInMinutes, format } from 'date-fns'

export interface CountdownInfo {
  label: string
  overdue: boolean
  absolute: string
}

export function getCountdown(serveAt: string | Date, now: Date): CountdownInfo {
  const target = typeof serveAt === 'string' ? new Date(serveAt) : serveAt
  const absolute = format(target, 'h:mm a')
  const minutes = differenceInMinutes(target, now)

  if (Number.isNaN(target.getTime())) {
    return { label: '—', overdue: false, absolute: '—' }
  }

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
