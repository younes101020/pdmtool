export type BiologicalSex = 'female' | 'male' | 'prefer_not'
export type ActivityLevel = 'low' | 'moderate' | 'high' | 'extreme'
export type FoodCategory = 'carbohydrate' | 'protein' | 'fat'
export type PreparationBasis = 'raw' | 'dry' | 'cooked' | 'ready'

export type UserProfile = {
  heightCm: number
  weightKg: number
  age: number
  sex: BiologicalSex
}

export type UserSelections = {
  activity: ActivityLevel
  carbohydrateFoodId: string
  proteinFoodId: string
  fatFoodId: string
}

export type MealInput = UserProfile & UserSelections

export type FoodNutrition = {
  calories: number
  protein: number
  carbohydrates: number
  fat: number
  fiber: number | null
  fiberNote?: string
}

export type FoodDefinition = {
  id: string
  name: string
  category: FoodCategory
  basis: PreparationBasis
  preparationLabel: string
  nutritionPer100g: FoodNutrition
  source: {
    name: string
    record: string
    url: string
  }
}

export type MacroTargets = {
  protein: number
  carbohydrates: number
  fat: number
}

export type DailyTargets = {
  bmr: number
  tdee: number
  surplus: number
  dailyCalories: number
  dailyMacros: MacroTargets
  mealCalories: number
  mealMacros: MacroTargets
}

export type MealItem = {
  food: FoodDefinition
  grams: number
  nutrition: FoodNutrition
}

export type GeneratedMeal = {
  targets: DailyTargets
  items: MealItem[]
  totals: FoodNutrition
  calorieDifference: number
}

export type MealFormValues = UserProfile & UserSelections
