import { NavLink } from 'react-router'
import {
  CalendarDays,
  Carrot,
  ChartColumn,
  HeartHandshake,
  Soup,
  UtensilsCrossed,
} from 'lucide-react'

/** Lower tabs only. My Baby lives in the upper header. Tracker is last. */
const TABS = [
  { to: '/ingredients', label: 'Ingredients', icon: Carrot },
  { to: '/meal', label: 'Meal', icon: UtensilsCrossed },
  { to: '/planar', label: 'Planar', icon: CalendarDays },
  { to: '/feeding', label: 'Feeding', icon: Soup },
  { to: '/care', label: 'Care', icon: HeartHandshake },
  { to: '/tracker', label: 'Tracker', icon: ChartColumn },
] as const

export function BottomNav() {
  return (
    <nav className="safe-bottom sticky bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur">
      <ul className="mx-auto grid max-w-lg grid-cols-6 gap-0.5 px-1 py-1.5">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted hover:text-ink',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`size-5 ${isActive ? 'stroke-[2.25]' : 'stroke-2'}`}
                    aria-hidden
                  />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
