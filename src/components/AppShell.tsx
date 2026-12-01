import { Outlet } from 'react-router'
import { BottomNav } from './BottomNav'

export function AppShell() {
  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col bg-lilac-soft shadow-sm">
      <main className="flex-1 overflow-y-auto pb-2">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
