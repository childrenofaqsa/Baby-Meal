import { differenceInMonths, parseISO } from 'date-fns'

/** Human-readable age plus total months, e.g. "2 years 4 months (30 months)". */
export function formatAge(dateOfBirth: string, now = new Date()): string {
  if (!dateOfBirth) return 'Age unknown'
  const dob = parseISO(dateOfBirth)
  if (Number.isNaN(dob.getTime())) return 'Age unknown'

  const totalMonths = Math.max(0, differenceInMonths(now, dob))
  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  const parts: string[] = []
  if (years > 0) parts.push(`${years} year${years === 1 ? '' : 's'}`)
  if (months > 0 || years === 0) parts.push(`${months} month${months === 1 ? '' : 's'}`)

  return `${parts.join(' ')} (${totalMonths} months)`
}
