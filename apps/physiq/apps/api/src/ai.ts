import OpenAI from "openai";
import {
  trainingProgramSchema,
  type ProfileInput,
  type TrainingProgram,
} from "@physiq/shared";
import type { AppConfig } from "./config.js";
import { detectImageContentType } from "./images.js";

export class ProgramGenerationError extends Error {
  constructor(
    message: string,
    readonly reason: "unconfigured" | "provider" | "invalid_response",
  ) {
    super(message);
    this.name = "ProgramGenerationError";
  }
}

export function parseTrainingProgram(content: string, sessionCount: number): TrainingProgram {
  let output: unknown;
  try {
    output = JSON.parse(content);
  } catch {
    throw new ProgramGenerationError("The AI provider returned invalid JSON.", "invalid_response");
  }

  const validated = trainingProgramSchema.safeParse(output);
  if (!validated.success) {
    throw new ProgramGenerationError(
      `The AI provider returned an invalid program: ${validated.error.issues[0]?.message ?? "schema mismatch"}`,
      "invalid_response",
    );
  }
  if (validated.data.sessions.length !== sessionCount) {
    throw new ProgramGenerationError(
      "The AI provider returned the wrong number of training sessions.",
      "invalid_response",
    );
  }
  return validated.data;
}

export async function generateTrainingProgram(
  config: AppConfig,
  profile: ProfileInput,
  photos: Array<{ type: string; data: Buffer }>,
): Promise<TrainingProgram> {
  if (!config.OPENAI_API_KEY) {
    throw new ProgramGenerationError("AI generation is not configured.", "unconfigured");
  }

  const imageParts = photos.map(({ type, data }) => {
    const contentType = detectImageContentType(data);
    if (!contentType) {
      throw new ProgramGenerationError("A stored photo is not a supported image.", "invalid_response");
    }
    return {
      type: "image_url" as const,
      image_url: {
        url: `data:${contentType};base64,${data.toString("base64")}`,
        detail: "low" as const,
      },
    };
  });

  const client = new OpenAI({ apiKey: config.OPENAI_API_KEY });
  let response;
  try {
    response = await client.chat.completions.create({
      model: config.OPENAI_MODEL,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Create safe, realistic strength training programs. Return only JSON matching this shape: {title:string,summary:string,sessions:[{name:string,targetMuscleGroups:string[],exercises:[{name:string,description:string,sets:number,repetitions:string,restSeconds:number,executionInstructions:string}]}],safetyNote:string}. Never estimate body measurements, body fat, or other precise physical attributes from images. Never diagnose medical conditions or injuries from images. Treat stated limitations as constraints, recommend avoiding painful movements, and encourage professional advice for injuries. Include exactly the requested number of weekly sessions and use only the selected equipment.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: JSON.stringify({
                profile,
                photos: photos.map((photo) => photo.type),
                instructions:
                  "Use photos only for broad, non-medical exercise planning context. Do not identify the person.",
              }),
            },
            ...imageParts,
          ],
        },
      ],
    });
  } catch (error) {
    throw new ProgramGenerationError(
      error instanceof Error ? error.message : "The AI provider request failed.",
      "provider",
    );
  }

  const content = response.choices[0]?.message.content;
  if (!content) {
    throw new ProgramGenerationError("The AI provider returned an empty program.", "invalid_response");
  }
  return parseTrainingProgram(content, profile.trainingFrequency);
}
