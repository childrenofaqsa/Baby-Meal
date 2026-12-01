import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components'

interface StubPageProps {
  title: string
  icon?: LucideIcon
  description?: string
}

export function StubPage({ title, icon, description }: StubPageProps) {
  return (
    <div>
      <PageHeader title={title} icon={icon} />
      <div className="p-6">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <p className="text-base font-semibold text-ink">{title}</p>
          <p className="mt-2 text-sm text-muted">
            {description ?? `${title} screen will be implemented in a later phase.`}
          </p>
        </div>
      </div>
    </div>
  )
}
