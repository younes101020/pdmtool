import { describe, expect, it } from "vitest";
import { parseTrainingProgram, ProgramGenerationError } from "../src/ai.js";

const program = {
  title: "Full Body",
  summary: "A balanced week of training.",
  sessions: [
    {
      name: "Session A",
      targetMuscleGroups: ["Chest", "Back"],
      exercises: [
        {
          name: "Push-up",
          description: "A controlled bodyweight press.",
          sets: 3,
          repetitions: "8-12",
          restSeconds: 90,
          executionInstructions: "Keep your trunk aligned.",
        },
      ],
    },
    {
      name: "Session B",
      targetMuscleGroups: ["Legs"],
      exercises: [
        {
          name: "Squat",
          description: "A bodyweight squat.",
          sets: 3,
          repetitions: "8-12",
          restSeconds: 90,
          executionInstructions: "Use a comfortable range of motion.",
        },
      ],
    },
  ],
  safetyNote: "Stop if an exercise causes pain.",
};

describe("AI response validation", () => {
  it("accepts a schema-valid program with the requested session count", () => {
    expect(parseTrainingProgram(JSON.stringify(program), 2)).toEqual(program);
  });

  it("rejects malformed JSON, unsafe fields, and a mismatched session count", () => {
    expect(() => parseTrainingProgram("{", 2)).toThrow(ProgramGenerationError);
    expect(() => parseTrainingProgram(JSON.stringify({ ...program, sessions: [] }), 2))
      .toThrow(ProgramGenerationError);
    expect(() => parseTrainingProgram(JSON.stringify(program), 3))
      .toThrow("wrong number of training sessions");
  });
});
