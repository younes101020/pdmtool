import { randomUUID } from "node:crypto";
import { fromNodeHeaders } from "better-auth/node";
import { and, desc, eq } from "drizzle-orm";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import rawBody from "fastify-raw-body";
import OpenAI from "openai";
import Stripe from "stripe";
import {
  photoTypeSchema,
  profileSchema,
  supportRequestSchema,
  type ProfileInput,
  type SupportRequest,
} from "@physiq/shared";
import type { AppConfig } from "./config.js";
import { createAuth } from "./auth.js";
import { createDatabase } from "./db/client.js";
import {
  generationCreditBalances,
  photos,
  profiles,
  trainingPrograms,
} from "./db/schema.js";
import { generateTrainingProgram, ProgramGenerationError } from "./ai.js";
import { ALLOWED_IMAGE_TYPES, detectImageContentType, MAX_PHOTO_BYTES } from "./images.js";
import { createStorage, type PhotoStorage } from "./storage.js";
import { createSupportEmailSender, type SupportEmailSender } from "./support.js";
import {
  createStripeClient,
  GENERATION_PACK_AMOUNT,
  GENERATION_PACK_CREDITS,
  GENERATION_PACK_CURRENCY,
  createGenerationPackCheckoutParams,
  grantPaidCheckoutCredits,
  persistProgramWithCredit,
} from "./billing.js";

type Database = ReturnType<typeof createDatabase>["db"];
type Auth = ReturnType<typeof createAuth>;

export type AppDependencies = {
  config: AppConfig;
  db: Database;
  auth: Auth;
  storage: PhotoStorage;
  generateProgram?: typeof generateTrainingProgram;
  sendSupportEmail?: SupportEmailSender;
  close?: () => Promise<void>;
};

async function authenticatedUserId(
  request: FastifyRequest,
  auth: Auth,
): Promise<string | null> {
  const session = await authenticatedSession(request, auth);
  return session?.user.id ?? null;
}

async function authenticatedSession(request: FastifyRequest, auth: Auth) {

  return auth.api.getSession({ headers: fromNodeHeaders(request.headers) });

}

export function createApp(dependencies: AppDependencies): FastifyInstance {
  const { config, db, auth, storage } = dependencies;
  const app = Fastify({ logger: true, bodyLimit: MAX_PHOTO_BYTES + 1024 });
  const stripe = createStripeClient(config);
  const sendSupportEmail = dependencies.sendSupportEmail ?? createSupportEmailSender(config);

  app.register(cors, {
    origin: config.WEB_ORIGIN,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  });
  app.register(multipart, {
    limits: { fileSize: MAX_PHOTO_BYTES, files: 1, parts: 1 },
  });

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("cache-control", "no-store");
    return payload;
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.post<{ Body: SupportRequest }>("/api/support", async (request, reply) => {
    const session = await authenticatedSession(request, auth);

    if (!session) return reply.code(401).send({ error: "Authentication required." });

    const parsed = supportRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Choisissez un sujet et ajoutez les détails." });
    }
    if (!sendSupportEmail) {
      request.log.error("Support email is not configured");
      return reply.code(503).send({ error: "Le formulaire de support n'est pas configuré." });
    }

    try {
      await sendSupportEmail({ ...parsed.data, userEmail: session.user.email });
      return reply.send({ success: true });
    } catch (error) {
      request.log.error({ err: error }, "Could not send support email");
      return reply.code(502).send({ error: "L'envoi du message a échoué. Réessayez plus tard." });
    }
  });

  app.register(async (billingRoutes) => {
    await billingRoutes.register(rawBody, {
      global: false,
      encoding: false,
    });

    billingRoutes.get("/api/billing/credits", async (request, reply) => {
      const userId = await authenticatedUserId(request, auth);
      if (!userId) return reply.code(401).send({ error: "Authentication required." });
      const [balance] = await db
        .select({ credits: generationCreditBalances.credits })
        .from(generationCreditBalances)
        .where(eq(generationCreditBalances.userId, userId))
        .limit(1);
      return { credits: balance?.credits ?? 0 };
    });

    billingRoutes.post("/api/billing/checkout", async (request, reply) => {
      const userId = await authenticatedUserId(request, auth);
      if (!userId) return reply.code(401).send({ error: "Authentication required." });
      if (!stripe) {
        return reply.code(503).send({ error: "Les paiements Stripe ne sont pas configurés." });
      }

      try {
        const session = await stripe.checkout.sessions.create(
          createGenerationPackCheckoutParams(userId, config.WEB_APP_URL),
        );
        if (!session.url) {
          request.log.error({ checkoutSessionId: session.id }, "Stripe Checkout returned no URL");
          return reply.code(502).send({ error: "Impossible de démarrer le paiement Stripe." });
        }
        return { url: session.url };
      } catch (error) {
        request.log.error({ err: error }, "Could not create Stripe Checkout session");
        return reply.code(502).send({ error: "Le paiement Stripe est temporairement indisponible." });
      }
    });

    billingRoutes.post(
      "/api/billing/webhook",
      { config: { rawBody: true } },
      async (request, reply) => {
        if (!stripe || !config.STRIPE_WEBHOOK_SECRET) {
          request.log.error("Stripe webhook signing is not configured");
          return reply.code(503).send({ error: "Stripe webhook is not configured." });
        }
        const signature = request.headers["stripe-signature"];
        if (typeof signature !== "string" || !Buffer.isBuffer(request.rawBody)) {
          return reply.code(400).send({ error: "Invalid Stripe webhook request." });
        }

        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(
            request.rawBody,
            signature,
            config.STRIPE_WEBHOOK_SECRET,
          );
        } catch (error) {
          request.log.warn(
            { reason: error instanceof Error ? error.message : "Unknown signature error" },
            "Rejected Stripe webhook signature",
          );
          return reply.code(400).send({ error: "Invalid Stripe webhook signature." });
        }

        if (event.type === "checkout.session.completed") {
          const checkout = event.data.object;
          if (checkout.client_reference_id !== checkout.metadata?.userId) {
            request.log.warn({ checkoutSessionId: checkout.id }, "Stripe Checkout owner metadata mismatch");
            return reply.code(400).send({ error: "Invalid Checkout session metadata." });
          }
          const result = await grantPaidCheckoutCredits(db, checkout);
          if (result === "ignored") {
            request.log.warn({ checkoutSessionId: checkout.id }, "Ignored unpaid or invalid Checkout session");
          } else {
            request.log.info(
              { checkoutSessionId: checkout.id, result },
              "Processed generation credit purchase",
            );
          }
        }
        return reply.send({ received: true });
      },
    );
  });

  app.route({
    method: ["GET", "POST", "OPTIONS"],
    url: "/api/auth/*",
    handler: async (request, reply) => {
      const headers = fromNodeHeaders(request.headers);
      headers.delete("content-length");
      const body =
        request.method === "GET" || request.method === "HEAD" || request.body === undefined
          ? undefined
          : JSON.stringify(request.body);
      const requestInit: RequestInit = { method: request.method, headers };
      if (body !== undefined) requestInit.body = body;
      const authRequest = new Request(
        new URL(request.raw.url ?? "/api/auth", config.BETTER_AUTH_URL),
        requestInit,
      );
      const response = await auth.handler(authRequest);
      const cookies = response.headers.getSetCookie();
      response.headers.forEach((value, key) => {
        if (key !== "set-cookie") reply.header(key, value);
      });
      if (cookies.length > 0) reply.header("set-cookie", cookies);
      reply.code(response.status);
      return reply.send(Buffer.from(await response.arrayBuffer()));
    },
  });

  app.get("/api/profile", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
    return { profile: profile ?? null };
  });

  app.put<{ Body: ProfileInput }>("/api/profile", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const parsed = profileSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid profile.", details: parsed.error.issues });
    }
    const values = {
      ...parsed.data,
      userId,
      updatedAt: new Date(),
    };
    const [profile] = await db
      .insert(profiles)
      .values(values)
      .onConflictDoUpdate({ target: profiles.userId, set: values })
      .returning();
    return { profile };
  });

  app.get("/api/photos", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const ownPhotos = await db.select().from(photos).where(eq(photos.userId, userId));
    const results = await Promise.all(
      ownPhotos.map(async (photo) => ({
        id: photo.id,
        photoType: photo.photoType,
        url: await storage.signedUrl(photo.storageKey),
        createdAt: photo.createdAt,
      })),
    );
    return { photos: results };
  });

  app.post<{ Querystring: { type?: string } }>("/api/photos", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const type = photoTypeSchema.safeParse(request.query.type);
    if (!type.success) return reply.code(400).send({ error: "A valid photo type is required." });

    const file = await request.file();
    if (!file) return reply.code(400).send({ error: "A photo file is required." });
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      return reply.code(415).send({ error: "Use a JPG, PNG, or WEBP image." });
    }
    const body = await file.toBuffer();
    if (file.file.truncated || body.length > MAX_PHOTO_BYTES) {
      return reply.code(413).send({ error: "Photos must be 10 MB or smaller." });
    }
    const detectedType = detectImageContentType(body);
    if (!detectedType || detectedType !== file.mimetype) {
      return reply.code(415).send({ error: "The file content does not match its image type." });
    }

    const [existing] = await db
      .select()
      .from(photos)
      .where(and(eq(photos.userId, userId), eq(photos.photoType, type.data)))
      .limit(1);
    const storageKey = `${userId}/${type.data}/${randomUUID()}`;
    await storage.put(storageKey, body, detectedType);

    try {
      const [saved] = await db
        .insert(photos)
        .values({ userId, photoType: type.data, storageKey })
        .onConflictDoUpdate({
          target: [photos.userId, photos.photoType],
          set: { storageKey, createdAt: new Date() },
        })
        .returning();
      if (existing) await storage.remove(existing.storageKey);
      return reply.code(201).send({
        photo: {
          id: saved!.id,
          photoType: saved!.photoType,
          url: await storage.signedUrl(storageKey),
        },
      });
    } catch (error) {
      await storage.remove(storageKey);
      throw error;
    }
  });

  app.delete<{ Params: { type: string } }>("/api/photos/:type", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const type = photoTypeSchema.safeParse(request.params.type);
    if (!type.success) return reply.code(400).send({ error: "Invalid photo type." });
    const [existing] = await db
      .select()
      .from(photos)
      .where(and(eq(photos.userId, userId), eq(photos.photoType, type.data)))
      .limit(1);
    if (existing) {
      await db.delete(photos).where(eq(photos.id, existing.id));
      await storage.remove(existing.storageKey);
    }
    return reply.code(204).send();
  });

  app.get("/api/programs", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    return {
      programs: await db
        .select()
        .from(trainingPrograms)
        .where(eq(trainingPrograms.userId, userId))
        .orderBy(desc(trainingPrograms.createdAt)),
    };
  });

  app.get("/api/programs/current", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const [program] = await db
      .select()
      .from(trainingPrograms)
      .where(eq(trainingPrograms.userId, userId))
      .orderBy(desc(trainingPrograms.createdAt))
      .limit(1);
    return { program: program ?? null };
  });

  app.post("/api/programs/generate", async (request, reply) => {
    const userId = await authenticatedUserId(request, auth);
    if (!userId) return reply.code(401).send({ error: "Authentication required." });
    const [creditBalance] = await db
      .select({ credits: generationCreditBalances.credits })
      .from(generationCreditBalances)
      .where(eq(generationCreditBalances.userId, userId))
      .limit(1);
    if (!creditBalance || creditBalance.credits < 1) {
      return reply.code(402).send({
        error: "Aucun crédit disponible. Achetez un pack pour générer votre programme.",
        credits: 0,
      });
    }
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
    if (!profile) return reply.code(409).send({ error: "Complete your fitness profile first." });
    const ownPhotos = await db.select().from(photos).where(eq(photos.userId, userId));
    if (ownPhotos.length === 0) {
      return reply.code(409).send({ error: "Upload at least one photo before generating a program." });
    }

    let program;
    try {
      const validatedProfile = profileSchema.parse({
        fitnessGoal: profile.fitnessGoal,
        experienceLevel: profile.experienceLevel,
        trainingFrequency: profile.trainingFrequency,
        availableEquipment: profile.availableEquipment,
        physicalLimitations: profile.physicalLimitations,
      });
      program = await (dependencies.generateProgram ?? generateTrainingProgram)(
        config,
        validatedProfile,
        await Promise.all(
          ownPhotos.map(async (photo) => ({
            type: photo.photoType,
            data: await storage.read(photo.storageKey),
          })),
        ),
      );
    } catch (error) {
      if (error instanceof ProgramGenerationError) {
        const statusCode = error.reason === "unconfigured" ? 503 : 502;
        request.log.error({ err: error, reason: error.reason }, "Training program generation failed");
        return reply.code(statusCode).send({
          error:
            error.reason === "unconfigured"
              ? "AI generation is not configured. Add OPENAI_API_KEY to the server environment."
              : "Could not generate a valid training program. Please try again.",
        });
      }
      if (error instanceof OpenAI.APIError) {
        request.log.error({ status: error.status, code: error.code }, "OpenAI request failed");
        return reply.code(502).send({ error: "The AI service is temporarily unavailable." });
      }
      throw error;
    }

    const saved = await persistProgramWithCredit(db, userId, program);
    if (!saved) {
      return reply.code(402).send({
        error: "Aucun crédit disponible. Achetez un pack pour générer votre programme.",
        credits: 0,
      });
    }
    return reply.code(201).send({ program: saved });
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "Unhandled API request error");
    const errorStatus =
      error instanceof Error && "statusCode" in error ? error.statusCode : undefined;
    const statusCode =
      typeof errorStatus === "number" && errorStatus >= 400 && errorStatus < 500
        ? errorStatus
        : 500;
    return reply.code(statusCode).send({
      error: statusCode === 413 ? "Photos must be 10 MB or smaller." : "An unexpected server error occurred.",
    });
  });

  app.addHook("onClose", async () => {
    await dependencies.close?.();
  });
  return app;
}
