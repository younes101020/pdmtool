import { foodById } from '../data/foods'
import { activitySchema, physicalSchema } from './schemas'
import type {
  ActivityLevel,
  DailyTargets,
  FoodDefinition,
  FoodCategory,
  FoodNutrition,
  GeneratedMeal,
  MealInput,
  MealItem,
  UserProfile,
} from './types'

export const activityFactors: Record<ActivityLevel, number> = {
  low: 1.2,
  moderate: 1.55,
  high: 1.725,
  extreme: 1.9,
}

export const dailySurplusCalories = 250
export const maximumFoodAmountGrams = 1000
const mealsPerDay = 3
const gramsPerUnit = 100
const portionPrecision = 10
const minimumPortionGrams = 0.1

export class MealGenerationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MealGenerationError'
  }
}

export function calculateBmr(profile: UserProfile): number {
  const parsed = physicalSchema.safeParse(profile)
  if (!parsed.success) {
    throw new MealGenerationError(parsed.error.issues[0]?.message ?? 'Vérifiez vos informations physiques.')
  }
  if (profile.sex === 'prefer_not') {
    throw new MealGenerationError(
      'Le calcul Mifflin–St Jeor nécessite le sexe biologique. Choisissez Femme ou Homme pour estimer vos besoins.',
    )
  }

  const sexConstant = profile.sex === 'female' ? -161 : 5
  return 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + sexConstant
}

export function calculateDailyTargets(
  profile: UserProfile,
  activity: ActivityLevel,
): DailyTargets {
  const bmr = calculateBmr(profile)
  const parsedActivity = activitySchema.safeParse({ activity })
  if (!parsedActivity.success) {
    throw new MealGenerationError('Choisissez un niveau d’activité reconnu.')
  }
  const tdee = bmr * activityFactors[activity]
  const dailyCalories = tdee + dailySurplusCalories
  const protein = profile.weightKg * 1.8
  const fat = profile.weightKg * 0.9
  const carbohydrates = (dailyCalories - 4 * protein - 9 * fat) / 4

  if (carbohydrates <= 0) {
    throw new MealGenerationError(
      'Les objectifs caloriques calculés ne permettent pas de définir une cible positive en glucides.',
    )
  }

  const dailyMacros = { protein, carbohydrates, fat }
  return {
    bmr,
    tdee,
    surplus: dailySurplusCalories,
    dailyCalories,
    dailyMacros,
    mealCalories: dailyCalories / mealsPerDay,
    mealMacros: {
      protein: protein / mealsPerDay,
      carbohydrates: carbohydrates / mealsPerDay,
      fat: fat / mealsPerDay,
    },
  }
}

function solveLinearSystem(matrix: number[][], vector: number[]): number[] {
  const augmented = matrix.map((row, index) => [...row, vector[index]])

  for (let column = 0; column < 3; column += 1) {
    let pivotRow = column
    for (let row = column + 1; row < 3; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivotRow][column])) {
        pivotRow = row
      }
    }

    if (Math.abs(augmented[pivotRow][column]) < 1e-10) {
      throw new MealGenerationError(
        'Ces aliments ont des profils nutritionnels trop proches pour calculer des quantités distinctes. Choisissez une autre source.',
      )
    }

    const currentRow = augmented[column]
    augmented[column] = augmented[pivotRow]
    augmented[pivotRow] = currentRow
    const pivot = augmented[column][column]
    for (let index = column; index < 4; index += 1) {
      augmented[column][index] /= pivot
    }

    for (let row = 0; row < 3; row += 1) {
      if (row === column) continue
      const factor = augmented[row][column]
      for (let index = column; index < 4; index += 1) {
        augmented[row][index] -= factor * augmented[column][index]
      }
    }
  }

  return augmented.map((row) => row[3])
}

function scaleNutrition(nutrition: FoodNutrition, grams: number): FoodNutrition {
  const factor = grams / gramsPerUnit
  return {
    calories: nutrition.calories * factor,
    protein: nutrition.protein * factor,
    carbohydrates: nutrition.carbohydrates * factor,
    fat: nutrition.fat * factor,
    fiber: nutrition.fiber === null ? null : nutrition.fiber * factor,
    ...(nutrition.fiberNote ? { fiberNote: nutrition.fiberNote } : {}),
  }
}

function sumNutrition(items: MealItem[]): FoodNutrition {
  return items.reduce<FoodNutrition>(
    (total, item) => ({
      calories: total.calories + item.nutrition.calories,
      protein: total.protein + item.nutrition.protein,
      carbohydrates: total.carbohydrates + item.nutrition.carbohydrates,
      fat: total.fat + item.nutrition.fat,
      fiber:
        total.fiber === null || item.nutrition.fiber === null
          ? null
          : total.fiber + item.nutrition.fiber,
    }),
    { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
  )
}

export function generateMeal(input: MealInput): GeneratedMeal {
  const targets = calculateDailyTargets(input, input.activity)
  const selectedFoodEntries: {
    food: FoodDefinition | undefined
    category: FoodCategory
  }[] = [
    { food: foodById.get(input.carbohydrateFoodId), category: 'carbohydrate' },
    { food: foodById.get(input.proteinFoodId), category: 'protein' },
    { food: foodById.get(input.fatFoodId), category: 'fat' },
  ]

  if (selectedFoodEntries.some(({ food }) => !food)) {
    throw new MealGenerationError('Un aliment sélectionné est introuvable. Choisissez à nouveau vos aliments.')
  }
  const selectedFoods = selectedFoodEntries
    .map(({ food }) => food)
    .filter((food): food is FoodDefinition => food !== undefined)

  if (selectedFoodEntries.some(({ category }, index) => selectedFoods[index].category !== category)) {
    throw new MealGenerationError('Chaque aliment doit correspondre à sa catégorie de macronutriment.')
  }

  const matrix = [
    selectedFoods.map((food) => food.nutritionPer100g.protein),
    selectedFoods.map((food) => food.nutritionPer100g.carbohydrates),
    selectedFoods.map((food) => food.nutritionPer100g.fat),
  ]
  const amountsInHundredGramUnits = solveLinearSystem(matrix, [
    targets.mealMacros.protein,
    targets.mealMacros.carbohydrates,
    targets.mealMacros.fat,
  ])
  const grams = amountsInHundredGramUnits.map(
    (amount) => Math.round(amount * gramsPerUnit * portionPrecision) / portionPrecision,
  )

  if (grams.some((amount) => !Number.isFinite(amount) || amount < minimumPortionGrams)) {
    throw new MealGenerationError(
      'Cette combinaison ne permet pas d’atteindre les trois objectifs avec des quantités positives. Essayez d’autres aliments.',
    )
  }

  if (grams.some((amount) => amount > maximumFoodAmountGrams)) {
    throw new MealGenerationError(
      `Cette combinaison demanderait plus de ${maximumFoodAmountGrams} g d’un même aliment. Essayez d’autres sources de macros.`,
    )
  }

  const items = selectedFoods.map((food, index) => ({
    food,
    grams: grams[index],
    nutrition: scaleNutrition(food.nutritionPer100g, grams[index]),
  }))
  const totals = sumNutrition(items)

  return {
    targets,
    items,
    totals,
    calorieDifference: totals.calories - targets.mealCalories,
  }
}
