import { useState, type PropsWithChildren } from 'react'
import { MassMealContext } from './MassMealState'
import type { GeneratedMeal, MealFormValues } from '../domain/types'

const initialDraft: MealFormValues = {
  heightCm: 175,
  weightKg: 70,
  age: 30,
  sex: 'male',
  activity: 'moderate',
  carbohydrateFoodId: 'brown-rice',
  proteinFoodId: 'chicken',
  fatFoodId: 'olive-oil',
}

export function MassMealProvider({ children }: PropsWithChildren) {
  const [draft, setDraft] = useState(initialDraft)
  const [result, setResult] = useState<GeneratedMeal | null>(null)

  return (
    <MassMealContext.Provider value={{ draft, setDraft, result, setResult }}>
      {children}
    </MassMealContext.Provider>
  )
}
