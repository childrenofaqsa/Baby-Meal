export type MealStatus =
  | 'will_make'
  | 'cooking'
  | 'cooked'
  | 'feeding'
  | 'fed'
  | 'discarded'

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

export type IngredientsZoom = 'sm' | 'md' | 'lg'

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

export interface Ingredient {
  id: string
  name: string
  categoryId: string
  imageUrl?: string
  imageBlob?: Blob
  favorite: boolean
  sortOrder: number
  /** Hidden from lists unless Settings "show paused items" is on. */
  paused: boolean
  /** Collapsed card chrome in the Ingredients grid. */
  minimized: boolean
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
  ingredientsZoom: IngredientsZoom
  showPausedItems: boolean
  moveCompletedTimescopesBelow: boolean
  showSupplementsInFeeding: boolean
  /** How many day columns the Tracker shows (today first). */
  trackerDayCount: TrackerDayCount
  /** When set, that tab opens in customize/reorder mode. */
  customizeTab: AppTabId | null
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  ingredientsZoom: 'md',
  showPausedItems: false,
  moveCompletedTimescopesBelow: true,
  showSupplementsInFeeding: true,
  trackerDayCount: 7,
  customizeTab: null,
}

export const APP_SETTINGS_META_KEY = 'app-settings'

export const TRACKER_DAY_COUNT_OPTIONS: TrackerDayCount[] = [7, 10, 14]

/** Dexie schema version (stores + upgrade path). */
export const SCHEMA_VERSION = 3
