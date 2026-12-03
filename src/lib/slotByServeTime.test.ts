import { describe, expect, it } from 'vitest'
import type { Slot } from '@/db'
import { serveTimeHHmm, slotIdForServeTime } from './slotByServeTime'

const slots: Slot[] = [
  { id: 'slot-breakfast', name: 'Breakfast', defaultTime: '08:00', order: 0 },
  { id: 'slot-midmorning', name: 'Mid-morning', defaultTime: '10:30', order: 1 },
  { id: 'slot-lunch', name: 'Lunch', defaultTime: '13:00', order: 2 },
  { id: 'slot-afternoon', name: 'Afternoon Snack', defaultTime: '16:00', order: 3 },
  { id: 'slot-dinner', name: 'Dinner', defaultTime: '19:00', order: 4 },
]

describe('serveTimeHHmm', () => {
  it('reads HH:mm from local ISO string', () => {
    expect(serveTimeHHmm('2026-12-03T09:15:00')).toBe('09:15')
  })
})

describe('slotIdForServeTime', () => {
  it('puts times after breakfast and before mid-morning under breakfast', () => {
    expect(slotIdForServeTime('2026-12-03T08:00:00', slots)).toBe('slot-breakfast')
    expect(slotIdForServeTime('2026-12-03T09:00:00', slots)).toBe('slot-breakfast')
    expect(slotIdForServeTime('2026-12-03T10:29:00', slots)).toBe('slot-breakfast')
  })

  it('starts mid-morning at its default time', () => {
    expect(slotIdForServeTime('2026-12-03T10:30:00', slots)).toBe('slot-midmorning')
    expect(slotIdForServeTime('2026-12-03T12:59:00', slots)).toBe('slot-midmorning')
  })

  it('assigns early morning to the first slot and late night to dinner', () => {
    expect(slotIdForServeTime('2026-12-03T06:00:00', slots)).toBe('slot-breakfast')
    expect(slotIdForServeTime('2026-12-03T21:00:00', slots)).toBe('slot-dinner')
  })

  it('returns null when there are no slots', () => {
    expect(slotIdForServeTime('2026-12-03T08:00:00', [])).toBeNull()
  })
})
