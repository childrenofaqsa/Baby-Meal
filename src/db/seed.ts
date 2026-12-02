import type { BabyMealDB } from './database'
import type { Category, Ingredient, Meal, Slot, BabyProfile } from './schema'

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

type SeedIngredient = Omit<
  Ingredient,
  'favorite' | 'sortOrder' | 'imageUrl' | 'paused' | 'minimized'
> & {
  themealdbName: string
}

const SEED_INGREDIENT_DEFS: SeedIngredient[] = [
  // Protein
  { id: 'ing-chicken', name: 'Chicken', categoryId: 'cat-protein', themealdbName: 'Chicken' },
  { id: 'ing-egg', name: 'Egg', categoryId: 'cat-protein', themealdbName: 'Egg' },
  { id: 'ing-fish', name: 'Fish', categoryId: 'cat-protein', themealdbName: 'Salmon' },
  { id: 'ing-beef', name: 'Beef', categoryId: 'cat-protein', themealdbName: 'Beef' },
  { id: 'ing-mutton', name: 'Mutton', categoryId: 'cat-protein', themealdbName: 'Lamb' },
  { id: 'ing-shrimp', name: 'Shrimp', categoryId: 'cat-protein', themealdbName: 'Prawns' },
  { id: 'ing-lentils', name: 'Lentils', categoryId: 'cat-protein', themealdbName: 'Lentils' },
  { id: 'ing-chickpeas', name: 'Chickpeas', categoryId: 'cat-protein', themealdbName: 'Chickpeas' },
  { id: 'ing-tofu', name: 'Tofu', categoryId: 'cat-protein', themealdbName: 'Tofu' },
  // Carbohydrates
  { id: 'ing-rice', name: 'Rice', categoryId: 'cat-carbs', themealdbName: 'Rice' },
  { id: 'ing-wheat', name: 'Wheat Flour', categoryId: 'cat-carbs', themealdbName: 'Flour' },
  { id: 'ing-semolina', name: 'Semolina', categoryId: 'cat-carbs', themealdbName: 'Semolina' },
  { id: 'ing-oats', name: 'Oats', categoryId: 'cat-carbs', themealdbName: 'Oats' },
  { id: 'ing-potato', name: 'Potato', categoryId: 'cat-carbs', themealdbName: 'Potatoes' },
  { id: 'ing-sweet-potato', name: 'Sweet Potato', categoryId: 'cat-carbs', themealdbName: 'Sweet Potatoes' },
  { id: 'ing-pasta', name: 'Pasta', categoryId: 'cat-carbs', themealdbName: 'Spaghetti' },
  { id: 'ing-bread', name: 'Bread', categoryId: 'cat-carbs', themealdbName: 'Bread' },
  // Vegetables
  { id: 'ing-carrot', name: 'Carrot', categoryId: 'cat-vegetables', themealdbName: 'Carrots' },
  { id: 'ing-spinach', name: 'Spinach', categoryId: 'cat-vegetables', themealdbName: 'Spinach' },
  { id: 'ing-broccoli', name: 'Broccoli', categoryId: 'cat-vegetables', themealdbName: 'Broccoli' },
  { id: 'ing-pumpkin', name: 'Pumpkin', categoryId: 'cat-vegetables', themealdbName: 'Pumpkin' },
  { id: 'ing-tomato', name: 'Tomato', categoryId: 'cat-vegetables', themealdbName: 'Tomato' },
  { id: 'ing-cucumber', name: 'Cucumber', categoryId: 'cat-vegetables', themealdbName: 'Cucumber' },
  { id: 'ing-peas', name: 'Peas', categoryId: 'cat-vegetables', themealdbName: 'Peas' },
  { id: 'ing-beans', name: 'Green Beans', categoryId: 'cat-vegetables', themealdbName: 'Green Beans' },
  { id: 'ing-cauliflower', name: 'Cauliflower', categoryId: 'cat-vegetables', themealdbName: 'Cabbage' },
  { id: 'ing-zucchini', name: 'Zucchini', categoryId: 'cat-vegetables', themealdbName: 'Courgettes' },
  // Fruits
  { id: 'ing-banana', name: 'Banana', categoryId: 'cat-fruits', themealdbName: 'Banana' },
  { id: 'ing-apple', name: 'Apple', categoryId: 'cat-fruits', themealdbName: 'Apple' },
  { id: 'ing-mango', name: 'Mango', categoryId: 'cat-fruits', themealdbName: 'Mango' },
  { id: 'ing-avocado', name: 'Avocado', categoryId: 'cat-fruits', themealdbName: 'Avocado' },
  { id: 'ing-pear', name: 'Pear', categoryId: 'cat-fruits', themealdbName: 'Pears' },
  { id: 'ing-blueberry', name: 'Blueberry', categoryId: 'cat-fruits', themealdbName: 'Blueberries' },
  { id: 'ing-strawberry', name: 'Strawberry', categoryId: 'cat-fruits', themealdbName: 'Strawberries' },
  { id: 'ing-orange', name: 'Orange', categoryId: 'cat-fruits', themealdbName: 'Orange' },
  // Dairy
  { id: 'ing-milk', name: 'Milk', categoryId: 'cat-dairy', themealdbName: 'Milk' },
  { id: 'ing-yogurt', name: 'Yogurt', categoryId: 'cat-dairy', themealdbName: 'Greek Yogurt' },
  { id: 'ing-cheese', name: 'Cheese', categoryId: 'cat-dairy', themealdbName: 'Cheese' },
  { id: 'ing-butter', name: 'Butter', categoryId: 'cat-dairy', themealdbName: 'Butter' },
  // Fats/Oils
  { id: 'ing-olive-oil', name: 'Olive Oil', categoryId: 'cat-fats', themealdbName: 'Olive Oil' },
  { id: 'ing-ghee', name: 'Ghee', categoryId: 'cat-fats', themealdbName: 'Ghee' },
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
}))

export const SEED_SLOTS: Slot[] = [
  { id: 'slot-breakfast', name: 'Breakfast', defaultTime: '08:00', order: 0 },
  { id: 'slot-midmorning', name: 'Mid-morning', defaultTime: '10:30', order: 1 },
  { id: 'slot-lunch', name: 'Lunch', defaultTime: '13:00', order: 2 },
  { id: 'slot-afternoon', name: 'Afternoon Snack', defaultTime: '16:00', order: 3 },
  { id: 'slot-dinner', name: 'Dinner', defaultTime: '19:00', order: 4 },
]

type MealSeed = Omit<Meal, 'sortOrder' | 'isCustom' | 'labelIds'>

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
      database.ingredients,
      database.meals,
      database.slots,
      database.baby,
    ],
    async () => {
      await database.categories.bulkPut(SEED_CATEGORIES)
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
