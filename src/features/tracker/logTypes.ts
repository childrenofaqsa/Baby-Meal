import type { LucideIcon } from 'lucide-react'
import {
  AlarmClock,
  Bath,
  BedDouble,
  Droplets,
  HeartPulse,
  Ruler,
  Scale,
  Sparkles,
} from 'lucide-react'
import type { LogType } from '@/db'

export interface QuickLogDef {
  type: LogType
  label: string
  icon: LucideIcon
  /** When set, sheet asks for a numeric value with this unit. */
  valueUnit?: string
  valueLabel?: string
  needsDescription?: boolean
}

export const QUICK_LOGS: QuickLogDef[] = [
  { type: 'wake', label: 'Wake up', icon: AlarmClock },
  { type: 'sleep', label: 'Sleep', icon: BedDouble },
  { type: 'pee', label: 'Pee', icon: Droplets },
  { type: 'potty', label: 'Potty', icon: Bath },
  { type: 'height', label: 'Height', icon: Ruler, valueUnit: 'cm', valueLabel: 'Height' },
  { type: 'weight', label: 'Weight', icon: Scale, valueUnit: 'kg', valueLabel: 'Weight' },
  {
    type: 'illness',
    label: 'Illness',
    icon: HeartPulse,
    needsDescription: true,
  },
  {
    type: 'custom',
    label: 'Custom',
    icon: Sparkles,
    needsDescription: true,
  },
]

export const LOG_TYPE_LABELS: Record<LogType, string> = {
  wake: 'Wake up',
  sleep: 'Sleep',
  pee: 'Pee',
  potty: 'Potty',
  height: 'Height',
  weight: 'Weight',
  illness: 'Illness',
  custom: 'Custom',
}

/** Wake/sleep detail views also surface recent eating for daily-rhythm context. */
export function showsEatingHistory(type: LogType): boolean {
  return type === 'wake' || type === 'sleep'
}
