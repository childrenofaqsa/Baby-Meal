export type MealStatus =
  | 'will_make'
  | 'cooking'
  | 'cooked'
  | 'feeding'
  | 'fed'
  | 'discarded'

export type MealTimeStatus = 'being_fed' | 'feeding_completed' | 'discarded'

export interface MealTimeStatusHistoryEntry {
  status: MealTimeStatus
  at: string // ISO timestamp
}

export interface MealTimeLog {
  id: string // `${date}:${slotId}`
  date: string // YYYY-MM-DD
  slotId: string
  status: MealTimeStatus | null
  statusTimes: Partial<Record<MealTimeStatus, string>>
  statusHistory: MealTimeStatusHistoryEntry[]
  photos: Blob[]
  note: string
}

export type LogType =
  | 'wake'
  | 'sleep'
  | 'pee'
  | 'potty'
  | 'height'
  | 'weight'
  | 'illness'
  | 'custom'

export type AmountUnit = 'g' | 'ml'

export type CareRecurrence = 'daily' | 'weekdays' | 'weekly'

/** JS `Date.getDay()` values: 0 = Sunday … 6 = Saturday. Used when recurrence is `weekly`. */
export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type TrackerDayCount = 7 | 10 | 14

/** Ingredient card/image scale in Settings (1–100). Default 25 matches the prior medium size. */
export type IngredientsZoom = number

export type AppTabId =
  | 'ingredients'
  | 'meal'
  | 'planar'
  | 'feeding'
  | 'care'
  | 'tracker'

export interface Category {
  id: string
  name: string
  order: number
}

/** Configurable nutrient / food-group tag used on ingredients (and derived for meals). */
export interface Nutrient {
  id: string
  name: string
  order: number
}

export interface Ingredient {
  id: string
  name: string
  categoryId: string
  imageUrl?: string
  imageBlob?: Blob
  favorite: boolean
  sortOrder: number
  /** Hidden from lists unless Settings "show paused items" is on (always shown in Customize). */
  paused: boolean
  /** Legacy; accordion UI removed — kept for backup compatibility. */
  minimized: boolean
  /** Selected nutrient tag ids from the configurable nutrients list. */
  nutrientIds: string[]
}

export interface OtherIngredient {
  ingredientId: string
  qty: number
  unit: string
}

/** Fully custom meal browse categories (not macro types). */
export interface MealCategory {
  id: string
  name: string
  order: number
}

export interface MealLabel {
  id: string
  name: string
  color: string
  order: number
}

export interface Meal {
  id: string
  name: string
  mainIngredientIds: string[]
  otherIngredients: OtherIngredient[]
  description: string
  imageUrl?: string
  imageBlob?: Blob
  babyFavorite: boolean
  favorite: boolean
  isCustom: boolean
  sortOrder: number
  mealCategoryId?: string
  labelIds: string[]
  /** Hidden from lists unless Settings "show paused items" is on (always shown in Customize). */
  paused: boolean
}

export interface Slot {
  id: string
  name: string
  /** HH:mm local time */
  defaultTime: string
  order: number
}

export interface PlanEntry {
  id: string
  date: string
  slotId: string
  mealId: string
  serveAt: string
  status: MealStatus
  remark: string
  servedAt?: string
  amount?: number
  unit?: AmountUnit
  beforePhoto?: Blob
  afterPhoto?: Blob
  /** When set, this plan meal is folded into a combined feeding for the day. */
  combinedFeedingId?: string
}

/** Unplanned feeding or a combined multi-meal feeding for a day. */
export interface FeedingEntry {
  id: string
  date: string
  name: string
  type?: string
  amount?: number
  unit?: AmountUnit
  serveAt: string
  beforePhoto?: Blob
  afterPhoto?: Blob
  note: string
  status: 'ready' | 'served' | 'discarded'
  servedAt?: string
  isUnplanned: boolean
  /** Plan entry ids merged into this feeding (feeding-only combine). */
  sourcePlanEntryIds: string[]
}

export interface Supplement {
  id: string
  name: string
  amount: string
  /** HH:mm local time */
  time: string
  recurrence: CareRecurrence
  /** Selected weekdays when `recurrence === 'weekly'`. Empty = every day (legacy). */
  weekDays: WeekDay[]
  icon: string
  imageBlob?: Blob
  sortOrder: number
  paused: boolean
}

export interface CareHabit {
  id: string
  name: string
  /** HH:mm local time */
  time: string
  icon: string
  imageBlob?: Blob
  sortOrder: number
  recurrence: CareRecurrence
  /** Selected weekdays when `recurrence === 'weekly'`. Empty = every day (legacy). */
  weekDays: WeekDay[]
}

export interface CareLog {
  id: string
  kind: 'supplement' | 'habit'
  itemId: string
  date: string
  done: boolean
  at?: string
}

export interface LogEntry {
  id: string
  type: LogType
  value?: number
  unit?: string
  at: string
  description: string
}

export interface BabyProfile {
  id: string
  name: string
  dateOfBirth: string
  sex: 'male' | 'female' | 'other' | ''
  photoBlob?: Blob
  likes: string
  dislikes: string
  allergies: string
  vaccinationNotes: string
}

export interface AppSettings {
  /** Card/image zoom scale 1–100 (default 25). */
  ingredientsZoom: IngredientsZoom
  showPausedItems: boolean
  moveCompletedTimescopesBelow: boolean
  showSupplementsInFeeding: boolean
  /**
   * When on, Feeding auto-combines multiple cooked meals that fall in the
   * same meal-time window (breakfast, lunch, …).
   */
  autoCombineCookedMeals: boolean
  /** How many day columns the Tracker shows (today first). */
  trackerDayCount: TrackerDayCount
  /** When set, that tab opens in customize/reorder mode. */
  customizeTab: AppTabId | null
  /** Show meal label pills on meal cards and pickers. */
  showMealLabels: boolean
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  ingredientsZoom: 25,
  showPausedItems: false,
  moveCompletedTimescopesBelow: true,
  showSupplementsInFeeding: true,
  autoCombineCookedMeals: false,
  trackerDayCount: 7,
  customizeTab: null,
  showMealLabels: true,
}

export const APP_SETTINGS_META_KEY = 'app-settings'

export const TRACKER_DAY_COUNT_OPTIONS: TrackerDayCount[] = [7, 10, 14]

export const INGREDIENTS_ZOOM_MIN = 1
export const INGREDIENTS_ZOOM_MAX = 100

/** Clamp / coerce zoom; maps legacy sm|md|lg string values. */
export function normalizeIngredientsZoom(value: unknown): IngredientsZoom {
  if (value === 'sm') return 15
  if (value === 'md') return 25
  if (value === 'lg') return 40
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return DEFAULT_APP_SETTINGS.ingredientsZoom
  return Math.min(
    INGREDIENTS_ZOOM_MAX,
    Math.max(INGREDIENTS_ZOOM_MIN, Math.round(n)),
  )
}

/** Image size in rem at the given zoom (25 ≈ prior medium thumb with fuller card fill). */
export function ingredientImageSizeRem(zoom: IngredientsZoom): number {
  return (normalizeIngredientsZoom(zoom) / 25) * 5.5
}

/** Grid column class derived from zoom scale. */
export function ingredientGridColsClass(zoom: IngredientsZoom): string {
  const z = normalizeIngredientsZoom(zoom)
  if (z <= 12) return 'grid-cols-5'
  if (z <= 20) return 'grid-cols-4'
  if (z <= 35) return 'grid-cols-3'
  if (z <= 55) return 'grid-cols-2'
  return 'grid-cols-1'
}

/** Dexie schema version (stores + upgrade path). */
export const SCHEMA_VERSION = 7
