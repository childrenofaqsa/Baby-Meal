import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Baby, Search, Settings, type LucideIcon } from 'lucide-react'
import { PageHeader } from './PageHeader'

interface AppTabHeaderProps {
  title: string
  icon?: LucideIcon
  /** Called when the header search icon is pressed. If omitted, toggles an inline search field. */
  onSearchClick?: () => void
  /** Controlled search query; when provided with onSearchChange, shows an expandable search row. */
  searchQuery?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  /** Extra actions rendered before My Baby / Settings (rare). Prefer in-tab controls. */
  extraActions?: ReactNode
}

/**
 * Consistent chrome for main tabs: title + search, My Baby, Settings.
 * Plus / reorder controls belong inside each tab body, not here.
 */
export function AppTabHeader({
  title,
  icon,
  onSearchClick,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search',
  extraActions,
}: AppTabHeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [searchOpen, setSearchOpen] = useState(Boolean(searchQuery))

  const handleSearchIcon = () => {
    if (onSearchClick) {
      onSearchClick()
      return
    }
    setSearchOpen((open) => {
      const next = !open
      if (next) queueMicrotask(() => inputRef.current?.focus())
      return next
    })
  }

  const showSearchRow = onSearchChange != null && (searchOpen || Boolean(searchQuery))

  return (
    <div>
      <PageHeader
        title={title}
        icon={icon}
        actions={
          <div className="flex items-center gap-0.5">
            {extraActions}
            <button
              type="button"
              onClick={handleSearchIcon}
              className="rounded-full p-2 text-white/90 hover:bg-white/15"
              aria-label={`Search ${title.toLowerCase()}`}
            >
              <Search className="size-5" />
            </button>
            <Link
              to="/baby"
              className="rounded-full p-2 text-white/90 hover:bg-white/15"
              aria-label="My Baby"
            >
              <Baby className="size-5" />
            </Link>
            <Link
              to="/settings"
              className="rounded-full p-2 text-white/90 hover:bg-white/15"
              aria-label="Settings"
            >
              <Settings className="size-5" />
            </Link>
          </div>
        }
      />
      {showSearchRow ? (
        <div className="border-b border-primary-dark/20 bg-primary px-4 pb-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary/70" />
            <input
              ref={inputRef}
              type="search"
              value={searchQuery ?? ''}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-2xl border-0 bg-white py-2.5 pl-9 pr-3 text-sm text-ink outline-none"
            />
          </label>
        </div>
      ) : null}
    </div>
  )
}
