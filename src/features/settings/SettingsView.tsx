import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components'
import { BackupSection } from './BackupSection'
import { CategoryManager } from './CategoryManager'
import { InstallSection } from './InstallSection'
import { SlotManager } from './SlotManager'

export function SettingsView() {
  return (
    <div className="flex min-h-full flex-col pb-24">
      <PageHeader
        title="Settings"
        leading={
          <Link
            to="/baby"
            className="rounded-full p-2 text-white/90 hover:bg-white/15"
            aria-label="Back to My Baby"
          >
            <ArrowLeft className="size-5" />
          </Link>
        }
      />

      <div className="flex flex-1 flex-col gap-6 px-4 py-5">
        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Day slots</h2>
          <SlotManager />
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Categories</h2>
          <CategoryManager />
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Backup & Restore</h2>
          <BackupSection />
        </section>

        <InstallSection />
      </div>
    </div>
  )
}
