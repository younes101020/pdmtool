import { describe, expect, it } from "vitest";
import {
  profileSchema,
  trainingProgramSchema,
} from "../src/index.js";

describe("shared validation schemas", () => {
  it("accepts valid profile values and supplies optional limitations", () => {
    expect(
      profileSchema.parse({
        fitnessGoal: "hypertrophy",
        experienceLevel: "beginner",
        trainingFrequency: 3,
        availableEquipment: "home",
      }).physicalLimitations,
    ).toBe("");
  });

  it("rejects unsafe training frequencies and malformed programs", () => {
    expect(
      profileSchema.safeParse({
        fitnessGoal: "hypertrophy",
        experienceLevel: "beginner",
        trainingFrequency: 8,
        availableEquipment: "home",
      }).success,
    ).toBe(false);
    expect(trainingProgramSchema.safeParse({ sessions: [] }).success).toBe(false);
  });
});
