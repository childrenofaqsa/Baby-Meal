export { db, dbErrorMessage, initDb, BabyMealDB } from './database'
export {
  AUTO_BACKUP_ENABLED_META_KEY,
  AUTO_BACKUP_INTERVAL_HOURS_META_KEY,
  BACKUP_APP_ID,
  DEFAULT_AUTO_BACKUP_INTERVAL_HOURS,
  LAST_BACKUP_AT_META_KEY,
  backupPayloadSchema,
  backupPayloadToJson,
  buildBackup,
  downloadBackup,
  getAutoBackupIntervalHours,
  getLastBackupAt,
  isAutoBackupEnabled,
  markBackupCompleted,
  parseBackup,
  restoreBackup,
  restoreFromFile,
  setAutoBackupEnabled,
  setAutoBackupIntervalHours,
  writeBackupToDirectory,
} from './backup'
export type { BackupPayload, RestoreOptions, RestoreResult } from './backup'
export {
  canRestoreFromOpfs,
  maybeRunAutoBackup,
  restoreFromOpfsBackup,
  runBackupNow,
} from './autoBackup'
export type { AutoBackupResult } from './autoBackup'
export {
  clearBackupFolder,
  ensureFolderPermission,
  getBackupFolderHandle,
  pickBackupFolder,
  setBackupFolderHandle,
  supportsBackupFolderPicker,
} from './backupFolderStore'
export {
  hasOpfsBackup,
  readOpfsBackup,
  supportsOpfsBackup,
  writeOpfsBackup,
} from './opfsBackup'
export {
  APP_SETTINGS_META_KEY,
  DEFAULT_APP_SETTINGS,
  INGREDIENTS_ZOOM_MAX,
  INGREDIENTS_ZOOM_MIN,
  SCHEMA_VERSION,
  TRACKER_DAY_COUNT_OPTIONS,
  ingredientGridColsClass,
  ingredientImageSizeRem,
  normalizeIngredientsZoom,
} from './schema'
export type {
  AmountUnit,
  AppSettings,
  AppTabId,
  BabyProfile,
  CareHabit,
  CareLog,
  CareRecurrence,
  Category,
  FeedingEntry,
  Ingredient,
  IngredientsZoom,
  LogEntry,
  LogType,
  Meal,
  MealCategory,
  MealLabel,
  MealStatus,
  Nutrient,
  OtherIngredient,
  PlanEntry,
  Slot,
  Supplement,
  TrackerDayCount,
  WeekDay,
} from './schema'
export {
  SEED_BABY,
  SEED_CATEGORIES,
  SEED_IMAGE_VERSION,
  SEED_INGREDIENTS,
  SEED_INGREDIENT_NUTRIENTS,
  SEED_MEALS,
  SEED_NUTRIENTS,
  SEED_SLOTS,
  refreshSeedImages,
  seedDatabase,
} from './seed'
export { seedDemoPlan } from './seedDemo'
