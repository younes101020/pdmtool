import { z } from "zod";

export const fitnessGoalSchema = z.enum([
  "muscle_gain",
  "hypertrophy",
  "general_fitness",
]);
export const experienceLevelSchema = z.enum([
  "beginner",
  "intermediate",
  "advanced",
]);
export const equipmentSchema = z.enum(["gym", "home"]);
export const photoTypeSchema = z.enum(["front", "side", "back"]);

export const profileSchema = z.object({
  fitnessGoal: fitnessGoalSchema,
  experienceLevel: experienceLevelSchema,
  trainingFrequency: z.number().int().min(1).max(7),
  availableEquipment: equipmentSchema,
  physicalLimitations: z.string().trim().max(1000).default(""),
});

export const photoUploadSchema = z.object({
  photoType: photoTypeSchema,
});

export const supportSubjectOptions = [
  "Je n'arrive pas à générer mon programme alors que j'ai des crédits",
  "Problème de compte ou de connexion",
  "Problème avec mes photos ou mon profil",
  "Problème de paiement ou de crédits",
  "Problème technique",
  "Suggestion ou amélioration",
  "Autre",
] as const;

export const supportRequestSchema = z.object({
  subject: z.enum(supportSubjectOptions),
  details: z.string().trim().min(1).max(5000),
});

export const exerciseSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(500),
  sets: z.number().int().min(1).max(10),
  repetitions: z.string().min(1).max(40),
  restSeconds: z.number().int().min(15).max(600),
  executionInstructions: z.string().min(1).max(1000),
});

export const trainingDaySchema = z.object({
  name: z.string().min(1).max(100),
  targetMuscleGroups: z.array(z.string().min(1).max(80)).min(1).max(8),
  exercises: z.array(exerciseSchema).min(1).max(12),
});

export const trainingProgramSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(1000),
  sessions: z.array(trainingDaySchema).min(1).max(7),
  safetyNote: z.string().min(1).max(500),
});

export type FitnessGoal = z.infer<typeof fitnessGoalSchema>;
export type ExperienceLevel = z.infer<typeof experienceLevelSchema>;
export type AvailableEquipment = z.infer<typeof equipmentSchema>;
export type PhotoType = z.infer<typeof photoTypeSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type SupportRequest = z.infer<typeof supportRequestSchema>;
export type TrainingProgram = z.infer<typeof trainingProgramSchema>;
