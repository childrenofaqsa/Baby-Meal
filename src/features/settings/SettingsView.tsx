import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { PageHeader } from '@/components'
import {
  INGREDIENTS_ZOOM_MAX,
  INGREDIENTS_ZOOM_MIN,
  TRACKER_DAY_COUNT_OPTIONS,
  type AppTabId,
  type TrackerDayCount,
} from '@/db'
import { openTabForCustomize, setAppSettings, useAppSettings } from '@/lib/appSettings'
import { BackupSection } from './BackupSection'
import { CategoryManager } from './CategoryManager'
import { InstallSection } from './InstallSection'
import { MealCategoryManager } from './MealCategoryManager'
import { NutrientManager } from './NutrientManager'
import { SlotManager } from './SlotManager'

const TAB_OPTIONS: { id: AppTabId; label: string; path: string }[] = [
  { id: 'ingredients', label: 'Ingredients', path: '/ingredients' },
  { id: 'meal', label: 'Meal', path: '/meal' },
  { id: 'planar', label: 'Planar', path: '/planar' },
  { id: 'feeding', label: 'Feeding', path: '/feeding' },
  { id: 'care', label: 'Care', path: '/care' },
  { id: 'tracker', label: 'Tracker', path: '/tracker' },
]

export function SettingsView() {
  const navigate = useNavigate()
  const settings = useAppSettings()

  const patch = (next: Parameters<typeof setAppSettings>[0]) => {
    void setAppSettings(next)
  }

  const customize = async (tab: AppTabId, path: string) => {
    await openTabForCustomize(tab)
    void navigate(path)
  }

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
          <h2 className="mb-3 text-base font-bold text-ink">Display</h2>
          <div className="space-y-3 rounded-2xl bg-surface p-4 shadow-sm">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">Ingredients zoom</p>
                <span className="text-xs font-semibold text-muted">{settings.ingredientsZoom}</span>
              </div>
              <input
                type="range"
                min={INGREDIENTS_ZOOM_MIN}
                max={INGREDIENTS_ZOOM_MAX}
                value={settings.ingredientsZoom}
                onChange={(e) => patch({ ingredientsZoom: Number(e.target.value) })}
                className="w-full accent-[var(--color-primary)]"
                aria-label="Ingredients zoom"
              />
              <div className="mt-1 flex justify-between text-[10px] text-muted">
                <span>Out</span>
                <span>In</span>
              </div>
            </div>

            <ToggleRow
              label="Show paused items"
              checked={settings.showPausedItems}
              onChange={(showPausedItems) => patch({ showPausedItems })}
            />

            <ToggleRow
              label="Show labels below meal name"
              description="In the Meal tab and meal picker, display custom badges, labels, and nutrients under each meal name."
              checked={settings.showMealLabels}
              onChange={(showMealLabels) => patch({ showMealLabels })}
            />

            <ToggleRow
              label="Move completed / discarded below"
              description="In Planar, fully done or discarded timescopes sort under the active ones."
              checked={settings.moveCompletedTimescopesBelow}
              onChange={(moveCompletedTimescopesBelow) =>
                patch({ moveCompletedTimescopesBelow })
              }
            />

            <ToggleRow
              label="Show supplements in Feeding"
              description="When on, today's supplements appear in the Feeding tab in time order."
              checked={settings.showSupplementsInFeeding}
              onChange={(showSupplementsInFeeding) => patch({ showSupplementsInFeeding })}
            />

            <ToggleRow
              label="Auto-combine cooked meals"
              description="In Feeding, merge cooked meals that share a meal-time window instead of combining them manually."
              checked={settings.autoCombineCookedMeals}
              onChange={(autoCombineCookedMeals) => patch({ autoCombineCookedMeals })}
            />

            <div className="border-t border-border pt-3">
              <p className="mb-2 text-sm font-semibold text-ink">Tracker day columns</p>
              <div className="flex gap-2">
                {TRACKER_DAY_COUNT_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => patch({ trackerDayCount: n as TrackerDayCount })}
                    className={[
                      'flex-1 rounded-full px-3 py-2 text-xs font-semibold',
                      settings.trackerDayCount === n
                        ? 'bg-primary text-white'
                        : 'border border-border bg-lilac-soft text-ink',
                    ].join(' ')}
                  >
                    {n} days
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Customize tabs</h2>
          <div className="grid grid-cols-2 gap-2">
            {TAB_OPTIONS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => void customize(tab.id, tab.path)}
                className="rounded-2xl border border-border bg-surface px-3 py-3 text-left text-sm font-semibold text-ink shadow-sm"
              >
                Customize {tab.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Day slots</h2>
          <SlotManager />
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Ingredient types</h2>
          <CategoryManager />
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Meal types</h2>
          <MealCategoryManager />
        </section>

        <section>
          <h2 className="mb-3 text-base font-bold text-ink">Nutrients</h2>
          <NutrientManager />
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

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border-t border-border pt-3 first:border-t-0 first:pt-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-4 accent-[var(--color-primary)]"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs text-muted">{description}</span>
        ) : null}
      </span>
    </label>
  )
}
