import type { BabyMealDB } from './database'
import type { Category, Ingredient, Meal, Nutrient, Slot, BabyProfile } from './schema'

/** Bump when seed CDN image URLs change so existing IndexedDB installs refresh. */
export const SEED_IMAGE_VERSION = '3'

const ingredientImage = (name: string) =>
  `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}.png`

/** Pass a real TheMealDB meal image filename (e.g. `1529446352.jpg`). */
const mealThumb = (filename: string) =>
  `https://www.themealdb.com/images/media/meals/${filename}`

export const SEED_CATEGORIES: Category[] = [
  { id: 'cat-protein', name: 'Protein', order: 0 },
  { id: 'cat-carbs', name: 'Carbohydrates', order: 1 },
  { id: 'cat-vegetables', name: 'Vegetables', order: 2 },
  { id: 'cat-fruits', name: 'Fruits', order: 3 },
  { id: 'cat-dairy', name: 'Dairy', order: 4 },
  { id: 'cat-fats', name: 'Fats/Oils', order: 5 },
]

export const SEED_NUTRIENTS: Nutrient[] = [
  { id: 'nut-protein', name: 'Protein', order: 0 },
  { id: 'nut-carbohydrates', name: 'Carbohydrates', order: 1 },
  { id: 'nut-fats', name: 'Fats/Oils', order: 2 },
  { id: 'nut-fruits', name: 'Fruits', order: 3 },
  { id: 'nut-vegetables', name: 'Vegetables', order: 4 },
  { id: 'nut-dairy', name: 'Dairy', order: 5 },
  { id: 'nut-fiber', name: 'Fiber', order: 6 },
  { id: 'nut-water', name: 'Water', order: 7 },
  { id: 'nut-vitamin-a', name: 'Vitamin A', order: 8 },
  { id: 'nut-vitamin-b1', name: 'Vitamin B1', order: 9 },
  { id: 'nut-vitamin-b2', name: 'Vitamin B2', order: 10 },
  { id: 'nut-vitamin-b3', name: 'Vitamin B3', order: 11 },
  { id: 'nut-vitamin-b6', name: 'Vitamin B6', order: 12 },
  { id: 'nut-vitamin-b9', name: 'Vitamin B9', order: 13 },
  { id: 'nut-vitamin-b12', name: 'Vitamin B12', order: 14 },
  { id: 'nut-vitamin-c', name: 'Vitamin C', order: 15 },
  { id: 'nut-vitamin-d', name: 'Vitamin D', order: 16 },
  { id: 'nut-vitamin-e', name: 'Vitamin E', order: 17 },
  { id: 'nut-vitamin-k', name: 'Vitamin K', order: 18 },
  { id: 'nut-calcium', name: 'Calcium', order: 19 },
  { id: 'nut-iron', name: 'Iron', order: 20 },
  { id: 'nut-zinc', name: 'Zinc', order: 21 },
  { id: 'nut-magnesium', name: 'Magnesium', order: 22 },
  { id: 'nut-potassium', name: 'Potassium', order: 23 },
  { id: 'nut-sodium', name: 'Sodium', order: 24 },
  { id: 'nut-minerals', name: 'Minerals', order: 25 },
]

type SeedIngredient = Omit<
  Ingredient,
  'favorite' | 'sortOrder' | 'imageUrl' | 'paused' | 'minimized'
> & {
  themealdbName: string
}

const SEED_INGREDIENT_DEFS: SeedIngredient[] = [
  // Protein
  {
    id: 'ing-chicken',
    name: 'Chicken',
    categoryId: 'cat-protein',
    themealdbName: 'Chicken',
    nutrientIds: ['nut-protein', 'nut-fats', 'nut-vitamin-b3', 'nut-vitamin-b6', 'nut-vitamin-b12', 'nut-iron', 'nut-zinc', 'nut-minerals'],
  },
  {
    id: 'ing-egg',
    name: 'Egg',
    categoryId: 'cat-protein',
    themealdbName: 'Egg',
    nutrientIds: ['nut-protein', 'nut-fats', 'nut-vitamin-a', 'nut-vitamin-b2', 'nut-vitamin-b12', 'nut-vitamin-d', 'nut-iron', 'nut-calcium', 'nut-minerals'],
  },
  {
    id: 'ing-fish',
    name: 'Fish',
    categoryId: 'cat-protein',
    themealdbName: 'Salmon',
    nutrientIds: ['nut-protein', 'nut-fats', 'nut-vitamin-b12', 'nut-vitamin-d', 'nut-calcium', 'nut-minerals'],
  },
  {
    id: 'ing-beef',
    name: 'Beef',
    categoryId: 'cat-protein',
    themealdbName: 'Beef',
    nutrientIds: ['nut-protein', 'nut-fats', 'nut-vitamin-b3', 'nut-vitamin-b12', 'nut-iron', 'nut-zinc', 'nut-minerals'],
  },
  {
    id: 'ing-mutton',
    name: 'Mutton',
    categoryId: 'cat-protein',
    themealdbName: 'Lamb',
    nutrientIds: ['nut-protein', 'nut-fats', 'nut-vitamin-b12', 'nut-iron', 'nut-zinc', 'nut-minerals'],
  },
  {
    id: 'ing-shrimp',
    name: 'Shrimp',
    categoryId: 'cat-protein',
    themealdbName: 'Prawns',
    nutrientIds: ['nut-protein', 'nut-vitamin-b12', 'nut-zinc', 'nut-minerals'],
  },
  {
    id: 'ing-lentils',
    name: 'Lentils',
    categoryId: 'cat-protein',
    themealdbName: 'Lentils',
    nutrientIds: ['nut-protein', 'nut-carbohydrates', 'nut-fiber', 'nut-vitamin-b9', 'nut-iron', 'nut-magnesium', 'nut-minerals'],
  },
  {
    id: 'ing-chickpeas',
    name: 'Chickpeas',
    categoryId: 'cat-protein',
    themealdbName: 'Chickpeas',
    nutrientIds: ['nut-protein', 'nut-carbohydrates', 'nut-fiber', 'nut-vitamin-b9', 'nut-iron', 'nut-minerals'],
  },
  {
    id: 'ing-tofu',
    name: 'Tofu',
    categoryId: 'cat-protein',
    themealdbName: 'Tofu',
    nutrientIds: ['nut-protein', 'nut-fats', 'nut-calcium', 'nut-iron', 'nut-minerals'],
  },
  // Carbohydrates
  {
    id: 'ing-rice',
    name: 'Rice',
    categoryId: 'cat-carbs',
    themealdbName: 'Rice',
    nutrientIds: ['nut-carbohydrates'],
  },
  {
    id: 'ing-wheat',
    name: 'Wheat Flour',
    categoryId: 'cat-carbs',
    themealdbName: 'Flour',
    nutrientIds: ['nut-carbohydrates', 'nut-fiber', 'nut-vitamin-b1', 'nut-iron'],
  },
  {
    id: 'ing-semolina',
    name: 'Semolina',
    categoryId: 'cat-carbs',
    themealdbName: 'Semolina',
    nutrientIds: ['nut-carbohydrates', 'nut-protein'],
  },
  {
    id: 'ing-oats',
    name: 'Oats',
    categoryId: 'cat-carbs',
    themealdbName: 'Oats',
    nutrientIds: ['nut-carbohydrates', 'nut-fiber', 'nut-protein', 'nut-iron', 'nut-magnesium', 'nut-minerals'],
  },
  {
    id: 'ing-potato',
    name: 'Potato',
    categoryId: 'cat-carbs',
    themealdbName: 'Potatoes',
    nutrientIds: ['nut-carbohydrates', 'nut-fiber', 'nut-vitamin-c', 'nut-potassium'],
  },
  {
    id: 'ing-sweet-potato',
    name: 'Sweet Potato',
    categoryId: 'cat-carbs',
    themealdbName: 'Sweet Potatoes',
    nutrientIds: ['nut-carbohydrates', 'nut-fiber', 'nut-vitamin-a', 'nut-vitamin-c', 'nut-potassium'],
  },
  {
    id: 'ing-pasta',
    name: 'Pasta',
    categoryId: 'cat-carbs',
    themealdbName: 'Spaghetti',
    nutrientIds: ['nut-carbohydrates'],
  },
  {
    id: 'ing-bread',
    name: 'Bread',
    categoryId: 'cat-carbs',
    themealdbName: 'Bread',
    nutrientIds: ['nut-carbohydrates', 'nut-fiber', 'nut-vitamin-b1'],
  },
  // Vegetables
  {
    id: 'ing-carrot',
    name: 'Carrot',
    categoryId: 'cat-vegetables',
    themealdbName: 'Carrots',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-a', 'nut-vitamin-k'],
  },
  {
    id: 'ing-spinach',
    name: 'Spinach',
    categoryId: 'cat-vegetables',
    themealdbName: 'Spinach',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-a', 'nut-vitamin-c', 'nut-vitamin-k', 'nut-vitamin-b9', 'nut-iron', 'nut-calcium', 'nut-minerals'],
  },
  {
    id: 'ing-broccoli',
    name: 'Broccoli',
    categoryId: 'cat-vegetables',
    themealdbName: 'Broccoli',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-c', 'nut-vitamin-k', 'nut-vitamin-b9'],
  },
  {
    id: 'ing-pumpkin',
    name: 'Pumpkin',
    categoryId: 'cat-vegetables',
    themealdbName: 'Pumpkin',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-a'],
  },
  {
    id: 'ing-tomato',
    name: 'Tomato',
    categoryId: 'cat-vegetables',
    themealdbName: 'Tomato',
    nutrientIds: ['nut-vegetables', 'nut-vitamin-a', 'nut-vitamin-c', 'nut-potassium'],
  },
  {
    id: 'ing-cucumber',
    name: 'Cucumber',
    categoryId: 'cat-vegetables',
    themealdbName: 'Cucumber',
    nutrientIds: ['nut-vegetables', 'nut-water', 'nut-vitamin-k'],
  },
  {
    id: 'ing-peas',
    name: 'Peas',
    categoryId: 'cat-vegetables',
    themealdbName: 'Peas',
    nutrientIds: ['nut-vegetables', 'nut-protein', 'nut-fiber', 'nut-vitamin-c', 'nut-vitamin-b9'],
  },
  {
    id: 'ing-beans',
    name: 'Green Beans',
    categoryId: 'cat-vegetables',
    themealdbName: 'Green Beans',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-c', 'nut-vitamin-k'],
  },
  {
    id: 'ing-cauliflower',
    name: 'Cauliflower',
    categoryId: 'cat-vegetables',
    themealdbName: 'Cabbage',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-c', 'nut-vitamin-k'],
  },
  {
    id: 'ing-zucchini',
    name: 'Zucchini',
    categoryId: 'cat-vegetables',
    themealdbName: 'Courgettes',
    nutrientIds: ['nut-vegetables', 'nut-fiber', 'nut-vitamin-c', 'nut-potassium'],
  },
  // Fruits
  {
    id: 'ing-banana',
    name: 'Banana',
    categoryId: 'cat-fruits',
    themealdbName: 'Banana',
    nutrientIds: ['nut-fruits', 'nut-carbohydrates', 'nut-fiber', 'nut-vitamin-b6', 'nut-potassium'],
  },
  {
    id: 'ing-apple',
    name: 'Apple',
    categoryId: 'cat-fruits',
    themealdbName: 'Apple',
    nutrientIds: ['nut-fruits', 'nut-fiber', 'nut-vitamin-c'],
  },
  {
    id: 'ing-mango',
    name: 'Mango',
    categoryId: 'cat-fruits',
    themealdbName: 'Mango',
    nutrientIds: ['nut-fruits', 'nut-fiber', 'nut-vitamin-a', 'nut-vitamin-c'],
  },
  {
    id: 'ing-avocado',
    name: 'Avocado',
    categoryId: 'cat-fruits',
    themealdbName: 'Avocado',
    nutrientIds: ['nut-fruits', 'nut-fats', 'nut-fiber', 'nut-vitamin-e', 'nut-vitamin-k', 'nut-potassium'],
  },
  {
    id: 'ing-pear',
    name: 'Pear',
    categoryId: 'cat-fruits',
    themealdbName: 'Pears',
    nutrientIds: ['nut-fruits', 'nut-fiber', 'nut-vitamin-c'],
  },
  {
    id: 'ing-blueberry',
    name: 'Blueberry',
    categoryId: 'cat-fruits',
    themealdbName: 'Blueberries',
    nutrientIds: ['nut-fruits', 'nut-fiber', 'nut-vitamin-c', 'nut-vitamin-k'],
  },
  {
    id: 'ing-strawberry',
    name: 'Strawberry',
    categoryId: 'cat-fruits',
    themealdbName: 'Strawberries',
    nutrientIds: ['nut-fruits', 'nut-fiber', 'nut-vitamin-c'],
  },
  {
    id: 'ing-orange',
    name: 'Orange',
    categoryId: 'cat-fruits',
    themealdbName: 'Orange',
    nutrientIds: ['nut-fruits', 'nut-fiber', 'nut-vitamin-c', 'nut-potassium'],
  },
  // Dairy
  {
    id: 'ing-milk',
    name: 'Milk',
    categoryId: 'cat-dairy',
    themealdbName: 'Milk',
    nutrientIds: ['nut-dairy', 'nut-protein', 'nut-water', 'nut-calcium', 'nut-vitamin-b12', 'nut-vitamin-d'],
  },
  {
    id: 'ing-yogurt',
    name: 'Yogurt',
    categoryId: 'cat-dairy',
    themealdbName: 'Greek Yogurt',
    nutrientIds: ['nut-dairy', 'nut-protein', 'nut-calcium', 'nut-vitamin-b12'],
  },
  {
    id: 'ing-cheese',
    name: 'Cheese',
    categoryId: 'cat-dairy',
    themealdbName: 'Cheese',
    nutrientIds: ['nut-dairy', 'nut-protein', 'nut-fats', 'nut-calcium', 'nut-vitamin-b12'],
  },
  {
    id: 'ing-butter',
    name: 'Butter',
    categoryId: 'cat-dairy',
    themealdbName: 'Butter',
    nutrientIds: ['nut-dairy', 'nut-fats', 'nut-vitamin-a'],
  },
  // Fats/Oils
  {
    id: 'ing-olive-oil',
    name: 'Olive Oil',
    categoryId: 'cat-fats',
    themealdbName: 'Olive Oil',
    nutrientIds: ['nut-fats', 'nut-vitamin-e'],
  },
  {
    id: 'ing-ghee',
    name: 'Ghee',
    categoryId: 'cat-fats',
    themealdbName: 'Ghee',
    nutrientIds: ['nut-fats', 'nut-vitamin-a'],
  },
]

export const SEED_INGREDIENTS: Ingredient[] = SEED_INGREDIENT_DEFS.map((item, index) => ({
  id: item.id,
  name: item.name,
  categoryId: item.categoryId,
  imageUrl: ingredientImage(item.themealdbName),
  favorite: ['ing-chicken', 'ing-rice', 'ing-banana', 'ing-carrot'].includes(item.id),
  sortOrder: index,
  paused: false,
  minimized: false,
  nutrientIds: item.nutrientIds,
}))

/** Seed nutrient ids by ingredient id — used when migrating existing installs. */
export const SEED_INGREDIENT_NUTRIENTS: Record<string, string[]> = Object.fromEntries(
  SEED_INGREDIENT_DEFS.map((item) => [item.id, item.nutrientIds]),
)

export const SEED_SLOTS: Slot[] = [
  { id: 'slot-breakfast', name: 'Breakfast', defaultTime: '08:00', order: 0 },
  { id: 'slot-midmorning', name: 'Mid-morning', defaultTime: '10:30', order: 1 },
  { id: 'slot-lunch', name: 'Lunch', defaultTime: '13:00', order: 2 },
  { id: 'slot-afternoon', name: 'Afternoon Snack', defaultTime: '16:00', order: 3 },
  { id: 'slot-dinner', name: 'Dinner', defaultTime: '19:00', order: 4 },
]

type MealSeed = Omit<Meal, 'sortOrder' | 'isCustom' | 'labelIds' | 'paused'>

const SEED_MEAL_DEFS: MealSeed[] = [
  {
    id: 'meal-chicken-ball-rice',
    name: 'Chicken Ball with Rice',
    mainIngredientIds: ['ing-chicken', 'ing-rice'],
    otherIngredients: [
      { ingredientId: 'ing-carrot', qty: 30, unit: 'g' },
      { ingredientId: 'ing-olive-oil', qty: 1, unit: 'tsp' },
    ],
    description: 'Soft chicken balls served with plain rice for little eaters.',
    imageUrl: mealThumb('fk80jp1763280767.jpg'),
    babyFavorite: true,
    favorite: true,
  },
  {
    id: 'meal-veg-khichuri',
    name: 'Vegetable Khichuri',
    mainIngredientIds: ['ing-rice', 'ing-lentils'],
    otherIngredients: [
      { ingredientId: 'ing-carrot', qty: 40, unit: 'g' },
      { ingredientId: 'ing-peas', qty: 20, unit: 'g' },
      { ingredientId: 'ing-ghee', qty: 1, unit: 'tsp' },
    ],
    description: 'Comforting rice and lentil porridge with soft vegetables.',
    imageUrl: mealThumb('wuxrtu1483564410.jpg'),
    babyFavorite: true,
    favorite: true,
  },
  {
    id: 'meal-egg-sandwich',
    name: 'Egg Sandwich',
    mainIngredientIds: ['ing-egg', 'ing-bread'],
    otherIngredients: [{ ingredientId: 'ing-butter', qty: 1, unit: 'tsp' }],
    description: 'Soft scrambled egg on lightly toasted bread.',
    imageUrl: mealThumb('hqaejl1695738653.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-fish-cutlet-rice',
    name: 'Fish Cutlet with Rice',
    mainIngredientIds: ['ing-fish', 'ing-rice'],
    otherIngredients: [
      { ingredientId: 'ing-potato', qty: 50, unit: 'g' },
      { ingredientId: 'ing-olive-oil', qty: 1, unit: 'tsp' },
    ],
    description: 'Mild fish cutlets mashed with potato, served with rice.',
    imageUrl: mealThumb('1548772327.jpg'),
    babyFavorite: false,
    favorite: true,
  },
  {
    id: 'meal-dal-porridge',
    name: 'Dal Porridge',
    mainIngredientIds: ['ing-lentils', 'ing-rice'],
    otherIngredients: [{ ingredientId: 'ing-ghee', qty: 1, unit: 'tsp' }],
    description: 'Silky lentil and rice porridge, easy to spoon.',
    imageUrl: mealThumb('sng9bm1765320170.jpg'),
    babyFavorite: true,
    favorite: false,
  },
  {
    id: 'meal-fruits-mash',
    name: 'Fruits Mash',
    mainIngredientIds: ['ing-banana', 'ing-apple'],
    otherIngredients: [{ ingredientId: 'ing-blueberry', qty: 20, unit: 'g' }],
    description: 'Fresh mashed banana, apple and blueberries.',
    imageUrl: mealThumb('1543774956.jpg'),
    babyFavorite: true,
    favorite: true,
  },
  {
    id: 'meal-carrot-puree',
    name: 'Carrot Puree',
    mainIngredientIds: ['ing-carrot'],
    otherIngredients: [{ ingredientId: 'ing-butter', qty: 0.5, unit: 'tsp' }],
    description: 'Smooth steamed carrot puree.',
    imageUrl: mealThumb('o2cd4r1764113576.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-spinach-rice',
    name: 'Spinach Rice',
    mainIngredientIds: ['ing-spinach', 'ing-rice'],
    otherIngredients: [{ ingredientId: 'ing-ghee', qty: 1, unit: 'tsp' }],
    description: 'Mild spinach stirred into soft rice.',
    imageUrl: mealThumb('gpz67p1560458984.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-pumpkin-soup',
    name: 'Pumpkin Soup',
    mainIngredientIds: ['ing-pumpkin'],
    otherIngredients: [
      { ingredientId: 'ing-milk', qty: 50, unit: 'ml' },
      { ingredientId: 'ing-butter', qty: 1, unit: 'tsp' },
    ],
    description: 'Creamy pumpkin soup thinned with milk.',
    imageUrl: mealThumb('usuqtp1511385394.jpg'),
    babyFavorite: true,
    favorite: false,
  },
  {
    id: 'meal-oat-banana',
    name: 'Oat Banana Bowl',
    mainIngredientIds: ['ing-oats', 'ing-banana'],
    otherIngredients: [{ ingredientId: 'ing-milk', qty: 80, unit: 'ml' }],
    description: 'Warm oats mashed with ripe banana.',
    imageUrl: mealThumb('sywswr1511383814.jpg'),
    babyFavorite: true,
    favorite: true,
  },
  {
    id: 'meal-sweet-potato-mash',
    name: 'Sweet Potato Mash',
    mainIngredientIds: ['ing-sweet-potato'],
    otherIngredients: [{ ingredientId: 'ing-butter', qty: 1, unit: 'tsp' }],
    description: 'Naturally sweet mashed sweet potato.',
    imageUrl: mealThumb('pa03n41777540582.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-chicken-veg-stew',
    name: 'Chicken Veg Stew',
    mainIngredientIds: ['ing-chicken', 'ing-potato'],
    otherIngredients: [
      { ingredientId: 'ing-carrot', qty: 40, unit: 'g' },
      { ingredientId: 'ing-peas', qty: 20, unit: 'g' },
    ],
    description: 'Soft chicken stew with potato, carrot and peas.',
    imageUrl: mealThumb('sypxpx1515365095.jpg'),
    babyFavorite: true,
    favorite: true,
  },
  {
    id: 'meal-yogurt-fruit',
    name: 'Yogurt with Fruit',
    mainIngredientIds: ['ing-yogurt', 'ing-banana'],
    otherIngredients: [{ ingredientId: 'ing-strawberry', qty: 30, unit: 'g' }],
    description: 'Plain yogurt topped with soft fruit pieces.',
    imageUrl: mealThumb('vmz7gl1614350221.jpg'),
    babyFavorite: true,
    favorite: false,
  },
  {
    id: 'meal-egg-rice',
    name: 'Egg Rice',
    mainIngredientIds: ['ing-egg', 'ing-rice'],
    otherIngredients: [{ ingredientId: 'ing-olive-oil', qty: 1, unit: 'tsp' }],
    description: 'Soft scrambled egg folded into rice.',
    imageUrl: mealThumb('1529446352.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-broccoli-pasta',
    name: 'Broccoli Pasta',
    mainIngredientIds: ['ing-broccoli', 'ing-pasta'],
    otherIngredients: [
      { ingredientId: 'ing-cheese', qty: 15, unit: 'g' },
      { ingredientId: 'ing-olive-oil', qty: 1, unit: 'tsp' },
    ],
    description: 'Tiny pasta with steamed broccoli and a touch of cheese.',
    imageUrl: mealThumb('0jv5gx1661040802.jpg'),
    babyFavorite: false,
    favorite: true,
  },
  {
    id: 'meal-avocado-toast',
    name: 'Avocado Toast Fingers',
    mainIngredientIds: ['ing-avocado', 'ing-bread'],
    otherIngredients: [],
    description: 'Mashed avocado on soft bread fingers.',
    imageUrl: mealThumb('1549542994.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-beef-mince-rice',
    name: 'Beef Mince Rice',
    mainIngredientIds: ['ing-beef', 'ing-rice'],
    otherIngredients: [
      { ingredientId: 'ing-carrot', qty: 30, unit: 'g' },
      { ingredientId: 'ing-tomato', qty: 20, unit: 'g' },
    ],
    description: 'Finely cooked beef mince with rice and soft veggies.',
    imageUrl: mealThumb('bc8v651619789840.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-cauliflower-mash',
    name: 'Cauliflower Mash',
    mainIngredientIds: ['ing-cauliflower'],
    otherIngredients: [
      { ingredientId: 'ing-potato', qty: 40, unit: 'g' },
      { ingredientId: 'ing-butter', qty: 1, unit: 'tsp' },
    ],
    description: 'Fluffy cauliflower and potato mash.',
    imageUrl: mealThumb('1550441882.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-chickpea-mash',
    name: 'Chickpea Mash',
    mainIngredientIds: ['ing-chickpeas'],
    otherIngredients: [
      { ingredientId: 'ing-olive-oil', qty: 1, unit: 'tsp' },
      { ingredientId: 'ing-carrot', qty: 20, unit: 'g' },
    ],
    description: 'Smooth chickpea mash with a hint of carrot.',
    imageUrl: mealThumb('tvtxpq1511464705.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-pear-oats',
    name: 'Pear Oatmeal',
    mainIngredientIds: ['ing-pear', 'ing-oats'],
    otherIngredients: [{ ingredientId: 'ing-milk', qty: 70, unit: 'ml' }],
    description: 'Gentle oatmeal sweetened with ripe pear.',
    imageUrl: mealThumb('rxvxrr1511797671.jpg'),
    babyFavorite: false,
    favorite: true,
  },
  {
    id: 'meal-zucchini-omelette',
    name: 'Zucchini Omelette',
    mainIngredientIds: ['ing-egg', 'ing-zucchini'],
    otherIngredients: [{ ingredientId: 'ing-cheese', qty: 10, unit: 'g' }],
    description: 'Soft omelette with finely grated zucchini.',
    imageUrl: mealThumb('hqaejl1695738653.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-mango-yogurt',
    name: 'Mango Yogurt',
    mainIngredientIds: ['ing-mango', 'ing-yogurt'],
    otherIngredients: [],
    description: 'Ripe mango blended into plain yogurt.',
    imageUrl: mealThumb('vmz7gl1614350221.jpg'),
    babyFavorite: true,
    favorite: true,
  },
  {
    id: 'meal-green-bean-rice',
    name: 'Green Bean Rice',
    mainIngredientIds: ['ing-beans', 'ing-rice'],
    otherIngredients: [{ ingredientId: 'ing-ghee', qty: 1, unit: 'tsp' }],
    description: 'Chopped soft green beans mixed into rice.',
    imageUrl: mealThumb('j8c1d51782772399.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-tofu-veg',
    name: 'Tofu Vegetable Bowl',
    mainIngredientIds: ['ing-tofu', 'ing-broccoli'],
    otherIngredients: [
      { ingredientId: 'ing-carrot', qty: 30, unit: 'g' },
      { ingredientId: 'ing-rice', qty: 60, unit: 'g' },
    ],
    description: 'Soft tofu cubes with steamed vegetables and rice.',
    imageUrl: mealThumb('j9nray1765657692.jpg'),
    babyFavorite: false,
    favorite: false,
  },
  {
    id: 'meal-semolina-porridge',
    name: 'Semolina Porridge',
    mainIngredientIds: ['ing-semolina', 'ing-milk'],
    otherIngredients: [{ ingredientId: 'ing-butter', qty: 1, unit: 'tsp' }],
    description: 'Creamy semolina porridge for breakfast.',
    imageUrl: mealThumb('sng9bm1765320170.jpg'),
    babyFavorite: true,
    favorite: false,
  },
]

export const SEED_MEALS: Meal[] = SEED_MEAL_DEFS.map((meal, index) => ({
  ...meal,
  isCustom: false,
  sortOrder: index,
  labelIds: [],
  paused: false,
}))

export const SEED_BABY: BabyProfile = {
  id: 'baby-default',
  name: 'Rafi',
  dateOfBirth: '2023-08-01',
  sex: 'male',
  likes: 'Chicken, Rice, Banana',
  dislikes: 'Egg (sometimes)',
  allergies: 'No known allergies',
  vaccinationNotes: 'Vaccination: Up to date',
}

export async function seedDatabase(database: BabyMealDB): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.categories,
      database.nutrients,
      database.ingredients,
      database.meals,
      database.slots,
      database.baby,
    ],
    async () => {
      await database.categories.bulkPut(SEED_CATEGORIES)
      await database.nutrients.bulkPut(SEED_NUTRIENTS)
      await database.ingredients.bulkPut(SEED_INGREDIENTS)
      await database.meals.bulkPut(SEED_MEALS)
      await database.slots.bulkPut(SEED_SLOTS)
      await database.baby.put(SEED_BABY)
    },
  )
}

/** Update CDN imageUrl fields for seeded rows without wiping user edits. */
export async function refreshSeedImages(database: BabyMealDB): Promise<void> {
  await database.transaction('rw', [database.ingredients, database.meals], async () => {
    for (const ingredient of SEED_INGREDIENTS) {
      await database.ingredients.update(ingredient.id, { imageUrl: ingredient.imageUrl })
    }
    for (const meal of SEED_MEALS) {
      await database.meals.update(meal.id, { imageUrl: meal.imageUrl })
    }
  })
}
