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
}

export interface OtherIngredient {
  ingredientId: string
  qty: number
  unit: string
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

export const SCHEMA_VERSION = 1
