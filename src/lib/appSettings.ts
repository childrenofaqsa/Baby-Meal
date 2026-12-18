import { useLiveQuery } from 'dexie-react-hooks'
import {
  APP_SETTINGS_META_KEY,
  DEFAULT_APP_SETTINGS,
  TRACKER_DAY_COUNT_OPTIONS,
  db,
  normalizeIngredientsZoom,
  type AppSettings,
  type AppTabId,
  type TrackerDayCount,
} from '@/db'

const LEGACY_TRACKER_DAY_COUNT_KEY = 'tracker-day-count'

function normalizeTrackerDayCount(value: unknown): TrackerDayCount | undefined {
  const n = typeof value === 'number' ? value : Number(value)
  return TRACKER_DAY_COUNT_OPTIONS.includes(n as TrackerDayCount)
    ? (n as TrackerDayCount)
    : undefined
}

function readLegacyTrackerDayCount(): TrackerDayCount | undefined {
  if (typeof localStorage === 'undefined') return undefined
  try {
    return normalizeTrackerDayCount(localStorage.getItem(LEGACY_TRACKER_DAY_COUNT_KEY))
  } catch {
    return undefined
  }
}

function clearLegacyTrackerDayCount(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(LEGACY_TRACKER_DAY_COUNT_KEY)
  } catch {
    // ignore
  }
}

export function parseAppSettings(raw: string | undefined): AppSettings {
  if (!raw) {
    return {
      ...DEFAULT_APP_SETTINGS,
      trackerDayCount: readLegacyTrackerDayCount() ?? DEFAULT_APP_SETTINGS.trackerDayCount,
    }
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    return {
      ingredientsZoom: normalizeIngredientsZoom(
        parsed.ingredientsZoom ?? DEFAULT_APP_SETTINGS.ingredientsZoom,
      ),
      showPausedItems: parsed.showPausedItems ?? DEFAULT_APP_SETTINGS.showPausedItems,
      moveCompletedTimescopesBelow:
        parsed.moveCompletedTimescopesBelow ??
        DEFAULT_APP_SETTINGS.moveCompletedTimescopesBelow,
      showSupplementsInFeeding:
        parsed.showSupplementsInFeeding ?? DEFAULT_APP_SETTINGS.showSupplementsInFeeding,
      autoCombineCookedMeals:
        parsed.autoCombineCookedMeals ?? DEFAULT_APP_SETTINGS.autoCombineCookedMeals,
      trackerDayCount:
        normalizeTrackerDayCount(parsed.trackerDayCount) ??
        readLegacyTrackerDayCount() ??
        DEFAULT_APP_SETTINGS.trackerDayCount,
      customizeTab:
        parsed.customizeTab === undefined
          ? DEFAULT_APP_SETTINGS.customizeTab
          : parsed.customizeTab,
      showMealLabels:
        typeof parsed.showMealLabels === 'boolean'
          ? parsed.showMealLabels
          : DEFAULT_APP_SETTINGS.showMealLabels,
    }
  } catch {
    return {
      ...DEFAULT_APP_SETTINGS,
      trackerDayCount: readLegacyTrackerDayCount() ?? DEFAULT_APP_SETTINGS.trackerDayCount,
    }
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  const row = await db.meta.get(APP_SETTINGS_META_KEY)
  return parseAppSettings(row?.value)
}

export async function setAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getAppSettings()
  const next: AppSettings = { ...current, ...patch }
  if (next.trackerDayCount !== undefined) {
    next.trackerDayCount =
      normalizeTrackerDayCount(next.trackerDayCount) ?? DEFAULT_APP_SETTINGS.trackerDayCount
  }
  next.ingredientsZoom = normalizeIngredientsZoom(next.ingredientsZoom)
  await db.meta.put({ key: APP_SETTINGS_META_KEY, value: JSON.stringify(next) })
  clearLegacyTrackerDayCount()
  return next
}

/** Persist trackerDayCount into app-settings once if only present in localStorage. */
export async function migrateTrackerDayCountSetting(): Promise<void> {
  const row = await db.meta.get(APP_SETTINGS_META_KEY)
  let storedHasDayCount = false
  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as Partial<AppSettings>
      storedHasDayCount = normalizeTrackerDayCount(parsed.trackerDayCount) !== undefined
    } catch {
      storedHasDayCount = false
    }
  }
  if (storedHasDayCount) {
    clearLegacyTrackerDayCount()
    return
  }
  const legacy = readLegacyTrackerDayCount()
  if (legacy === undefined && row?.value) {
    // Ensure new installs get the field written when settings already exist.
    const current = parseAppSettings(row.value)
    await db.meta.put({ key: APP_SETTINGS_META_KEY, value: JSON.stringify(current) })
    return
  }
  if (legacy !== undefined) {
    await setAppSettings({ trackerDayCount: legacy })
  }
}

export async function clearCustomizeTab(): Promise<void> {
  await setAppSettings({ customizeTab: null })
}

export async function openTabForCustomize(tab: AppTabId): Promise<void> {
  await setAppSettings({ customizeTab: tab })
}

/** Live settings for React views. */
export function useAppSettings(): AppSettings {
  const row = useLiveQuery(() => db.meta.get(APP_SETTINGS_META_KEY), [])
  return parseAppSettings(row?.value)
}
