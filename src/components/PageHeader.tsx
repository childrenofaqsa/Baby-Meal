import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  icon?: LucideIcon
  leading?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, icon: Icon, leading, actions }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-primary text-white">
      <div className="flex items-center gap-3 px-4 py-4">
        {leading}
        {!leading && Icon ? <Icon className="size-6 shrink-0" aria-hidden /> : null}
        <h1 className="flex-1 text-xl font-bold tracking-tight">{title}</h1>
        {actions}
      </div>
    </header>
  )
}
