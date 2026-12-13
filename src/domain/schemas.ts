import { z } from 'zod'

export const physicalSchema = z.object({
  heightCm: z.number({ error: 'Saisissez votre taille en centimètres.' }).min(130, 'La taille doit être comprise entre 130 et 220 cm.').max(220, 'La taille doit être comprise entre 130 et 220 cm.'),
  weightKg: z.number({ error: 'Saisissez votre poids en kilogrammes.' }).min(35, 'Le poids doit être compris entre 35 et 250 kg.').max(250, 'Le poids doit être compris entre 35 et 250 kg.'),
  age: z.number({ error: 'Saisissez votre âge.' }).int('Indiquez un âge entier.').min(18, 'MassMeal est conçu pour les adultes (18 ans et plus).').max(100, 'L’âge doit être compris entre 18 et 100 ans.'),
  sex: z.enum(['female', 'male', 'prefer_not'], { error: 'Choisissez une option.' }),
})

export const activitySchema = z.object({
  activity: z.enum(['low', 'moderate', 'high', 'extreme'], { error: 'Choisissez un niveau d’activité.' }),
})

export const foodSelectionsSchema = z.object({
  carbohydrateFoodId: z.string().min(1, 'Choisissez une source de glucides.'),
  proteinFoodId: z.string().min(1, 'Choisissez une source de protéines.'),
  fatFoodId: z.string().min(1, 'Choisissez une source de lipides.'),
})

export const mealFormSchema = physicalSchema
  .extend(activitySchema.shape)
  .extend(foodSelectionsSchema.shape)
