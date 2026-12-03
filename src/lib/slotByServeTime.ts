import type { Slot } from '@/db'

/** Extract HH:mm from an ISO-ish local serveAt (`YYYY-MM-DDTHH:mm…`). */
export function serveTimeHHmm(serveAt: string): string {
  const match = /T(\d{2}:\d{2})/.exec(serveAt)
  if (match) return match[1]
  try {
    const d = new Date(serveAt)
    if (!Number.isNaN(d.getTime())) {
      const hh = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      return `${hh}:${mm}`
    }
  } catch {
    // fall through
  }
  return '00:00'
}

/**
 * Assign a meal to a timescope by serve clock time.
 * Window for slot i is [slot[i].defaultTime, slot[i+1].defaultTime);
 * the last slot runs until end of day. Times before the first slot
 * still belong to the first slot.
 */
export function slotIdForServeTime(serveAt: string, slots: Slot[]): string | null {
  if (slots.length === 0) return null
  const sorted = [...slots].sort((a, b) => a.order - b.order || a.defaultTime.localeCompare(b.defaultTime))
  const time = serveTimeHHmm(serveAt)

  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i].defaultTime
    const end = sorted[i + 1]?.defaultTime
    if (time >= start && (end === undefined || time < end)) {
      return sorted[i].id
    }
  }

  if (time < sorted[0].defaultTime) return sorted[0].id
  return sorted[sorted.length - 1].id
}
