import { format, subDays, subMonths } from 'date-fns'
import type { BabyMealDB } from './database'
import { db } from './database'
import type { LogEntry, PlanEntry } from './schema'

function isoAt(date: string, time: string): string {
  return `${date}T${time}:00`
}

/** Sample day plan + growth logs for screenshots. Idempotent via meta key. */
export async function seedDemoPlan(database: BabyMealDB = db): Promise<void> {
  const already = await database.meta.get('demo-seeded')
  if (already) return

  const today = format(new Date(), 'yyyy-MM-dd')
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')

  const planEntries: PlanEntry[] = [
    {
      id: 'demo-plan-breakfast',
      date: today,
      slotId: 'slot-breakfast',
      mealId: 'meal-semolina-porridge',
      serveAt: isoAt(today, '08:00'),
      status: 'fed',
      remark: 'Ate well',
      servedAt: isoAt(today, '08:05'),
      amount: 110,
      unit: 'g',
    },
    {
      id: 'demo-plan-midmorning',
      date: today,
      slotId: 'slot-midmorning',
      mealId: 'meal-fruits-mash',
      serveAt: isoAt(today, '10:30'),
      status: 'fed',
      remark: '',
      servedAt: isoAt(today, '10:40'),
      amount: 80,
      unit: 'g',
    },
    {
      id: 'demo-plan-lunch',
      date: today,
      slotId: 'slot-lunch',
      mealId: 'meal-chicken-ball-rice',
      serveAt: isoAt(today, '13:00'),
      status: 'cooked',
      remark: 'Ready to serve',
    },
    {
      id: 'demo-plan-afternoon',
      date: today,
      slotId: 'slot-afternoon',
      mealId: 'meal-yogurt-fruit',
      serveAt: isoAt(today, '16:00'),
      status: 'will_make',
      remark: '',
    },
    {
      id: 'demo-plan-dinner',
      date: today,
      slotId: 'slot-dinner',
      mealId: 'meal-veg-khichuri',
      serveAt: isoAt(today, '19:00'),
      status: 'cooking',
      remark: 'Simmering',
    },
    {
      id: 'demo-plan-yest-dinner',
      date: yesterday,
      slotId: 'slot-dinner',
      mealId: 'meal-egg-rice',
      serveAt: isoAt(yesterday, '19:00'),
      status: 'fed',
      remark: '',
      servedAt: isoAt(yesterday, '19:15'),
      amount: 120,
      unit: 'g',
    },
    {
      id: 'demo-plan-yest-lunch',
      date: yesterday,
      slotId: 'slot-lunch',
      mealId: 'meal-oat-banana',
      serveAt: isoAt(yesterday, '13:00'),
      status: 'fed',
      remark: '',
      servedAt: isoAt(yesterday, '13:10'),
      amount: 95,
      unit: 'g',
    },
  ]

  const weightPoints = [
    { monthsAgo: 3, value: 9.0 },
    { monthsAgo: 2, value: 9.6 },
    { monthsAgo: 1, value: 10.1 },
    { monthsAgo: 0, value: 10.2 },
  ]
  const heightPoints = [
    { monthsAgo: 3, value: 78 },
    { monthsAgo: 2, value: 79.5 },
    { monthsAgo: 1, value: 81 },
    { monthsAgo: 0, value: 82 },
  ]

  const logs: LogEntry[] = [
    ...weightPoints.map((point, index) => {
      const at = format(subMonths(new Date(), point.monthsAgo), 'yyyy-MM-dd')
      return {
        id: `demo-log-weight-${index}`,
        type: 'weight' as const,
        value: point.value,
        unit: 'kg',
        at: isoAt(at, '09:00'),
        description: 'Routine check',
      }
    }),
    ...heightPoints.map((point, index) => {
      const at = format(subMonths(new Date(), point.monthsAgo), 'yyyy-MM-dd')
      return {
        id: `demo-log-height-${index}`,
        type: 'height' as const,
        value: point.value,
        unit: 'cm',
        at: isoAt(at, '09:05'),
        description: 'Routine check',
      }
    }),
    {
      id: 'demo-log-wake',
      type: 'wake',
      at: isoAt(today, '07:00'),
      description: 'Woke up cheerful',
    },
    {
      id: 'demo-log-sleep',
      type: 'sleep',
      at: isoAt(yesterday, '20:30'),
      description: 'Night sleep',
    },
  ]

  await database.transaction('rw', [database.planEntries, database.logs, database.meta], async () => {
    await database.planEntries.bulkPut(planEntries)
    await database.logs.bulkPut(logs)
    await database.meta.put({ key: 'demo-seeded', value: '1' })
  })
}
