import { createContext } from 'react'
import type { GeneratedMeal, MealFormValues } from '../domain/types'

export type MassMealContextValue = {
  draft: MealFormValues
  setDraft: (draft: MealFormValues) => void
  result: GeneratedMeal | null
  setResult: (result: GeneratedMeal | null) => void
}

export const MassMealContext = createContext<MassMealContextValue | null>(null)
