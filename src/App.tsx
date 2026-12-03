import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components'
import { initDb, maybeRunAutoBackup, seedDemoPlan } from '@/db'
import { migrateTrackerDayCountSetting } from '@/lib/appSettings'
import { requestPersistentStorage } from '@/lib/persistentStorage'
import {
  BabyPage,
  CarePage,
  FeedingPage,
  IngredientsPage,
  MealPage,
  PlanarPage,
  SchedulePage,
  SelectMealsPage,
  SettingsPage,
  TrackerPage,
} from '@/routes'

export default function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    initDb()
      .then(async () => {
        await migrateTrackerDayCountSetting()
        // Best-effort: reduce IndexedDB eviction risk across PWA updates.
        void requestPersistentStorage()
        const params = new URLSearchParams(window.location.search)
        if (params.has('demo')) {
          await seedDemoPlan()
        }
        if (!cancelled) setReady(true)
        // After UI is ready, write due automatic backups without blocking first paint.
        void maybeRunAutoBackup()
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to open database')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <div className="flex min-h-full items-center justify-center bg-lilac-soft p-6 text-center">
        <div className="rounded-2xl bg-surface p-6 shadow-sm">
          <p className="font-semibold text-ink">Could not start Baby Meal Planner</p>
          <p className="mt-2 text-sm text-muted">{error}</p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-full items-center justify-center bg-lilac-soft">
        <p className="text-sm font-medium text-primary">Loading…</p>
      </div>
    )
  }

  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/ingredients" replace />} />
          <Route path="ingredients" element={<IngredientsPage />} />
          <Route path="meal" element={<MealPage />} />
          <Route path="planar" element={<PlanarPage />} />
          <Route path="feeding" element={<FeedingPage />} />
          <Route path="care" element={<CarePage />} />
          <Route path="tracker" element={<TrackerPage />} />
          <Route path="baby" element={<BabyPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="select-meals" element={<SelectMealsPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="*" element={<Navigate to="/ingredients" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
