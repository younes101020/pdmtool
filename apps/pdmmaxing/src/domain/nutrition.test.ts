import { describe, expect, it } from 'vitest'
import { calculateBmr, calculateDailyTargets, generateMeal, MealGenerationError } from './nutrition'
import type { MealInput, UserProfile } from './types'

const profile: UserProfile = { heightCm: 175, weightKg: 70, age: 30, sex: 'male' }
const input: MealInput = {
  ...profile,
  activity: 'moderate',
  carbohydrateFoodId: 'brown-rice',
  proteinFoodId: 'chicken',
  fatFoodId: 'olive-oil',
}

describe('nutrition calculations', () => {
  it('calculates Mifflin–St Jeor BMR for both constants', () => {
    expect(calculateBmr(profile)).toBeCloseTo(1648.75)
    expect(calculateBmr({ ...profile, sex: 'female' })).toBeCloseTo(1482.75)
  })

  it('applies activity, surplus, and macro targets in the correct units', () => {
    const targets = calculateDailyTargets(profile, 'moderate')

    expect(targets.tdee).toBeCloseTo(1648.75 * 1.55)
    expect(targets.dailyCalories).toBeCloseTo(targets.tdee + 250)
    expect(targets.surplus).toBe(250)
    expect(targets.dailyMacros.protein).toBe(126)
    expect(targets.dailyMacros.fat).toBe(63)
    expect(targets.dailyMacros.carbohydrates).toBeCloseTo(
      (targets.dailyCalories - 4 * 126 - 9 * 63) / 4,
    )
    expect(targets.mealMacros.protein).toBeCloseTo(targets.dailyMacros.protein / 3)
  })

  it('uses the configured coefficient for each activity level', () => {
    const bmr = calculateBmr(profile)

    expect(calculateDailyTargets(profile, 'low').tdee).toBeCloseTo(bmr * 1.2)
    expect(calculateDailyTargets(profile, 'moderate').tdee).toBeCloseTo(bmr * 1.55)
    expect(calculateDailyTargets(profile, 'high').tdee).toBeCloseTo(bmr * 1.725)
    expect(calculateDailyTargets(profile, 'extreme').tdee).toBeCloseTo(bmr * 1.9)
  })

  it('solves meal quantities from the three selected nutrient profiles', () => {
    const meal = generateMeal(input)
    const displayedProtein = meal.items.reduce((sum, item) => sum + item.nutrition.protein, 0)
    const displayedCarbs = meal.items.reduce((sum, item) => sum + item.nutrition.carbohydrates, 0)
    const displayedFat = meal.items.reduce((sum, item) => sum + item.nutrition.fat, 0)

    expect(meal.items).toHaveLength(3)
    expect(displayedProtein).toBeCloseTo(meal.targets.mealMacros.protein, 1)
    expect(displayedCarbs).toBeCloseTo(meal.targets.mealMacros.carbohydrates, 1)
    expect(displayedFat).toBeCloseTo(meal.targets.mealMacros.fat, 1)
    expect(meal.totals.calories).toBeCloseTo(
      meal.items.reduce((sum, item) => sum + item.grams * item.food.nutritionPer100g.calories / 100, 0),
    )
  })

  it('rejects profiles that cannot be estimated and impossible food combinations', () => {
    expect(() => calculateBmr({ ...profile, sex: 'prefer_not' })).toThrow(MealGenerationError)
    expect(() => calculateBmr({ ...profile, age: 17 })).toThrow(MealGenerationError)
    expect(() => calculateBmr({ ...profile, heightCm: 129 })).toThrow(MealGenerationError)
    expect(() => calculateBmr({ ...profile, weightKg: 251 })).toThrow(MealGenerationError)
    expect(() =>
      generateMeal({ ...input, carbohydrateFoodId: 'oats', proteinFoodId: 'eggs', fatFoodId: 'egg-yolk' }),
    ).toThrow(MealGenerationError)
    expect(() => generateMeal({ ...input, carbohydrateFoodId: 'missing-food' })).toThrow(MealGenerationError)
  })

  it('rejects a portion above the practical per-food limit', () => {
    expect(() =>
      generateMeal({
        ...input,
        heightCm: 220,
        weightKg: 250,
        age: 18,
        activity: 'extreme',
        carbohydrateFoodId: 'potatoes',
      }),
    ).toThrow(/plus de 1000 g/)
  })
})
