import { useState } from 'react'
import { ChartColumn } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '@/components'
import { db, type LogType } from '@/db'
import { EventHistory } from './EventHistory'
import { FeedingHistory } from './FeedingHistory'
import { GrowthCharts } from './GrowthCharts'
import { QUICK_LOGS, type TrackerTab } from './logTypes'
import { QuickLogSheet } from './QuickLogSheet'

const TABS: { id: TrackerTab; label: string }[] = [
  { id: 'food', label: 'Food' },
  { id: 'growth', label: 'Growth' },
  { id: 'events', label: 'Events' },
]

export function TrackerView() {
  const [tab, setTab] = useState<TrackerTab>('food')
  const [logType, setLogType] = useState<LogType | null>(null)
  const [eventFilter, setEventFilter] = useState<LogType | 'all'>('all')
  const [showAllFeedings, setShowAllFeedings] = useState(false)

  const logs = useLiveQuery(async () => {
    const all = await db.logs.toArray()
    return all.sort((a, b) => b.at.localeCompare(a.at))
  }, [])

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Tracker" icon={ChartColumn} />

      <div className="px-4 pt-4">
        <div className="flex rounded-full bg-lilac p-1">
          {TABS.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={[
                  'flex-1 rounded-full py-2 text-sm font-semibold transition-colors',
                  active ? 'bg-primary text-white shadow-sm' : 'text-muted',
                ].join(' ')}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-4 py-5">
        {tab === 'food' ? (
          <>
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Feeding History</h2>
                <button
                  type="button"
                  onClick={() => setShowAllFeedings((v) => !v)}
                  className="text-sm font-semibold text-primary"
                >
                  {showAllFeedings ? 'Show less' : 'View All ›'}
                </button>
              </div>
              <FeedingHistory limit={showAllFeedings ? undefined : 5} />
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Growth Progress</h2>
                <button
                  type="button"
                  onClick={() => setTab('growth')}
                  className="text-sm font-semibold text-primary"
                >
                  View Chart ›
                </button>
              </div>
              <GrowthCharts logs={logs ?? []} show="weight" />
            </section>
          </>
        ) : null}

        {tab === 'growth' ? (
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Growth charts</h2>
            <GrowthCharts logs={logs ?? []} show="both" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              {QUICK_LOGS.filter((q) => q.type === 'weight' || q.type === 'height').map(
                (item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setLogType(item.type)}
                      className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-3 text-left text-sm font-semibold text-ink shadow-sm"
                    >
                      <span className="flex size-9 items-center justify-center rounded-full bg-lilac text-primary">
                        <Icon className="size-4" />
                      </span>
                      Log {item.label}
                    </button>
                  )
                },
              )}
            </div>
          </section>
        ) : null}

        {tab === 'events' ? (
          <>
            <section>
              <h2 className="mb-3 text-base font-bold text-ink">Quick log</h2>
              <div className="grid grid-cols-4 gap-2">
                {QUICK_LOGS.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setLogType(item.type)}
                      className="flex flex-col items-center gap-1.5 rounded-2xl bg-surface px-1 py-3 text-center shadow-sm"
                    >
                      <span className="flex size-10 items-center justify-center rounded-full bg-lilac text-primary">
                        <Icon className="size-5" />
                      </span>
                      <span className="text-[10px] font-semibold leading-tight text-ink">
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-base font-bold text-ink">History</h2>
              <EventHistory
                logs={logs ?? []}
                filter={eventFilter}
                onFilterChange={setEventFilter}
              />
            </section>
          </>
        ) : null}
      </div>

      <QuickLogSheet type={logType} onClose={() => setLogType(null)} />
    </div>
  )
}
