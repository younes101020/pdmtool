import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import Stripe from "stripe";
import { createApp } from "../src/app.js";
import { createAuth } from "../src/auth.js";
import { loadConfig } from "../src/config.js";
import { createDatabase } from "../src/db/client.js";
import { photos, users } from "../src/db/schema.js";
import { MAX_PHOTO_BYTES } from "../src/images.js";
import { createStorage } from "../src/storage.js";
import { GENERATION_PACK_AMOUNT } from "../src/billing.js";
import { generateTrainingProgram } from "../src/ai.js";
import {
  supportSubjectOptions,
  type SupportRequest,
  type TrainingProgram,
} from "@physiq/shared";

const webhookSecret = "whsec_physIQ_integration_test_secret";
const config = {
  ...loadConfig(),
  STRIPE_SECRET_KEY: "sk_test_physIQ_integration",
  STRIPE_WEBHOOK_SECRET: webhookSecret,
};
const { db, pool } = createDatabase(config);
const storage = createStorage(config);
const auth = createAuth(config, db);
const stripe = new Stripe(config.STRIPE_SECRET_KEY);
let generationMode: "configured-failure" | "success" = "configured-failure";
const testProgram: TrainingProgram = {
  title: "Test programme",
  summary: "A balanced test programme.",
  sessions: [
    {
      name: "Séance complète",
      targetMuscleGroups: ["Full body"],
      exercises: [
        {
          name: "Squat",
          description: "A controlled bodyweight squat.",
          sets: 3,
          repetitions: "8-12",
          restSeconds: 90,
          executionInstructions: "Move through a comfortable range.",
        },
      ],
    },
    {
      name: "Séance complète B",
      targetMuscleGroups: ["Full body"],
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
  ],
  safetyNote: "Stop if you feel pain.",
};
const app: FastifyInstance = createApp({
  config,
  db,
  auth,
  storage,
  sendSupportEmail: async (request) => {
    supportEmailRequests.push(request);
  },
  generateProgram: (programConfig, profile, ownPhotos) =>
    generationMode === "success"
      ? Promise.resolve(testProgram)
      : generateTrainingProgram(programConfig, profile, ownPhotos),
  close: () => pool.end(),
});
const testPassword = "PHYSIQ-test-password-2026!";
const emailPrefix = `integration-${randomUUID()}`;
const testEmails = [`${emailPrefix}-one@example.test`, `${emailPrefix}-two@example.test`];
const supportEmailRequests: Array<SupportRequest & { userEmail: string }> = [];

type TestUser = { email: string; cookie: string };

async function createUser(email: string): Promise<TestUser> {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-up/email",
    headers: { origin: config.WEB_ORIGIN },
    payload: { name: "Integration Test", email, password: testPassword },
  });
  expect(response.statusCode).toBe(200);
  const setCookie = response.headers["set-cookie"];
  const cookie = (Array.isArray(setCookie) ? setCookie[0] : setCookie)?.split(";")[0];
  if (!cookie) throw new Error("Better Auth did not create an authenticated session cookie.");
  return { email, cookie };
}

function checkoutCompletedEvent(
  userId: string,
  amountTotal = GENERATION_PACK_AMOUNT,
  clientReferenceId = userId,
) {
  const sessionId = `cs_test_${randomUUID().replaceAll("-", "")}`;
  const event = {
    id: `evt_${randomUUID().replaceAll("-", "")}`,
    object: "event",
    api_version: "2025-08-27.basil",
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: sessionId,
        object: "checkout.session",
        client_reference_id: clientReferenceId,
        metadata: { userId, product: "generation_credit_pack" },
        mode: "payment",
        payment_status: "paid",
        amount_total: amountTotal,
        currency: "eur",
        payment_intent: `pi_${randomUUID().replaceAll("-", "")}`,
      },
    },
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: "checkout.session.completed",
  };
  const payload = JSON.stringify(event);
  return {
    payload,
    sessionId,
    signature: stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret }),
  };
}

function multipartPhoto(bytes: Buffer, contentType = "image/png") {
  const boundary = "physiq-integration-boundary";
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="front.png"\r\nContent-Type: ${contentType}\r\n\r\n`,
    ),
    bytes,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return {
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
    payload,
  };
}

describe("authenticated REST integration", () => {
  let firstUser: TestUser;
  let secondUser: TestUser;

  beforeAll(async () => {
    await app.ready();
    firstUser = await createUser(testEmails[0]!);
    secondUser = await createUser(testEmails[1]!);
  });

  afterAll(async () => {
    const testUsers = await db.select().from(users).where(inArray(users.email, testEmails));
    const testUserIds = testUsers.map((user) => user.id);
    const ownPhotos =
      testUserIds.length > 0
        ? await db.select().from(photos).where(inArray(photos.userId, testUserIds))
        : [];
    await Promise.all(
      ownPhotos
        .filter((photo) => testUserIds.includes(photo.userId))
        .map((photo) => storage.remove(photo.storageKey)),
    );
    if (testUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, testUserIds));
    }
    await app.close();
  });

  it("registers and logs in users, then rejects unauthenticated profile access", async () => {
    const login = await app.inject({
      method: "POST",
      url: "/api/auth/sign-in/email",
      headers: { origin: config.WEB_ORIGIN },
      payload: { email: firstUser.email, password: testPassword },
    });
    expect(login.statusCode).toBe(200);

    const response = await app.inject({ method: "GET", url: "/api/profile" });
    expect(response.statusCode).toBe(401);
    const credits = await app.inject({ method: "GET", url: "/api/billing/credits" });
    expect(credits.statusCode).toBe(401);
    const checkout = await app.inject({ method: "POST", url: "/api/billing/checkout" });
    expect(checkout.statusCode).toBe(401);
    const support = await app.inject({
      method: "POST",
      url: "/api/support",
      payload: { subject: supportSubjectOptions[0], details: "Need help." },
    });
    expect(support.statusCode).toBe(401);
  });

  it("validates and sends authenticated support requests", async () => {
    const request: SupportRequest = {
      subject: supportSubjectOptions[0],
      details: "I cannot generate even though I still have credits.",
    };
    const response = await app.inject({
      method: "POST",
      url: "/api/support",
      headers: { cookie: firstUser.cookie },
      payload: request,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ success: true });
    expect(supportEmailRequests.at(-1)).toEqual({
      ...request,
      userEmail: firstUser.email,
    });

    const invalidSubject = await app.inject({
      method: "POST",
      url: "/api/support",
      headers: { cookie: firstUser.cookie },
      payload: { subject: "Unknown", details: "Need help." },
    });
    expect(invalidSubject.statusCode).toBe(400);

    const emptyDetails = await app.inject({
      method: "POST",
      url: "/api/support",
      headers: { cookie: firstUser.cookie },
      payload: { subject: supportSubjectOptions[0], details: "   " },
    });
    expect(emptyDetails.statusCode).toBe(400);
  });

  it("keeps profiles and private photos isolated between users", async () => {
    const profile = {
      fitnessGoal: "hypertrophy",
      experienceLevel: "beginner",
      trainingFrequency: 2,
      availableEquipment: "home",
      physicalLimitations: "",
    };
    const saveProfile = await app.inject({
      method: "PUT",
      url: "/api/profile",
      headers: { cookie: firstUser.cookie },
      payload: profile,
    });
    expect(saveProfile.statusCode).toBe(200);

    const otherProfile = await app.inject({
      method: "GET",
      url: "/api/profile",
      headers: { cookie: secondUser.cookie },
    });
    expect(otherProfile.json()).toEqual({ profile: null });

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const uploaded = await app.inject({
      method: "POST",
      url: "/api/photos?type=front",
      headers: { cookie: firstUser.cookie, ...multipartPhoto(validPng).headers },
      payload: multipartPhoto(validPng).payload,
    });
    expect(uploaded.statusCode).toBe(201);
    expect(uploaded.json().photo.url).toContain("X-Amz-Expires=300");

    const otherPhotos = await app.inject({
      method: "GET",
      url: "/api/photos",
      headers: { cookie: secondUser.cookie },
    });
    expect(otherPhotos.json()).toEqual({ photos: [] });
    const otherDelete = await app.inject({
      method: "DELETE",
      url: "/api/photos/front",
      headers: { cookie: secondUser.cookie },
    });
    expect(otherDelete.statusCode).toBe(204);
    const stillOwned = await app.inject({
      method: "GET",
      url: "/api/photos",
      headers: { cookie: firstUser.cookie },
    });
    expect(stillOwned.json().photos).toHaveLength(1);

    await app.inject({
      method: "PUT",
      url: "/api/profile",
      headers: { cookie: secondUser.cookie },
      payload: profile,
    });
    const generationWithoutPhoto = await app.inject({
      method: "POST",
      url: "/api/programs/generate",
      headers: { cookie: secondUser.cookie },
    });
    expect(generationWithoutPhoto.statusCode).toBe(402);

    const invalidImage = await app.inject({
      method: "POST",
      url: "/api/photos?type=side",
      headers: { cookie: firstUser.cookie, ...multipartPhoto(Buffer.from("not an image")).headers },
      payload: multipartPhoto(Buffer.from("not an image")).payload,
    });
    expect(invalidImage.statusCode).toBe(415);

    const oversizedImage = Buffer.alloc(MAX_PHOTO_BYTES + 1);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(oversizedImage);
    const oversized = multipartPhoto(oversizedImage);
    const tooLarge = await app.inject({
      method: "POST",
      url: "/api/photos?type=side",
      headers: { cookie: firstUser.cookie, ...oversized.headers },
      payload: oversized.payload,
    });
    expect(tooLarge.statusCode).toBe(413);
  });

  it("grants paid packs once from signed Stripe webhooks and keeps credits on AI failure", async () => {
    const invalidSignature = await app.inject({
      method: "POST",
      url: "/api/billing/webhook",
      headers: { "content-type": "application/json", "stripe-signature": "invalid" },
      payload: "{}",
    });
    expect(invalidSignature.statusCode).toBe(400);

    const invalidAmount = checkoutCompletedEvent(await firstUserId(), GENERATION_PACK_AMOUNT - 1);
    const invalidAmountResponse = await app.inject({
      method: "POST",
      url: "/api/billing/webhook",
      headers: {
        "content-type": "application/json",
        "stripe-signature": invalidAmount.signature,
      },
      payload: invalidAmount.payload,
    });
    expect(invalidAmountResponse.statusCode).toBe(200);
    expect((await readCredits(firstUser.cookie)).credits).toBe(0);

    const wrongOwner = checkoutCompletedEvent(
      await firstUserId(),
      GENERATION_PACK_AMOUNT,
      await secondUserId(),
    );
    const wrongOwnerResponse = await app.inject({
      method: "POST",
      url: "/api/billing/webhook",
      headers: {
        "content-type": "application/json",
        "stripe-signature": wrongOwner.signature,
      },
      payload: wrongOwner.payload,
    });
    expect(wrongOwnerResponse.statusCode).toBe(400);

    const deletedOwner = checkoutCompletedEvent(`deleted-${randomUUID()}`);
    const deletedOwnerResponse = await app.inject({
      method: "POST",
      url: "/api/billing/webhook",
      headers: {
        "content-type": "application/json",
        "stripe-signature": deletedOwner.signature,
      },
      payload: deletedOwner.payload,
    });
    expect(deletedOwnerResponse.statusCode).toBe(200);
    expect((await readCredits(firstUser.cookie)).credits).toBe(0);

    const checkout = checkoutCompletedEvent(await firstUserId());
    const webhookRequest = {
      method: "POST" as const,
      url: "/api/billing/webhook",
      headers: {
        "content-type": "application/json",
        "stripe-signature": checkout.signature,
      },
      payload: checkout.payload,
    };
    expect((await app.inject(webhookRequest)).statusCode).toBe(200);
    expect((await app.inject(webhookRequest)).statusCode).toBe(200);
    expect((await readCredits(firstUser.cookie)).credits).toBe(3);

    const generation = await app.inject({
      method: "POST",
      url: "/api/programs/generate",
      headers: { cookie: firstUser.cookie },
    });
    expect(generation.statusCode).toBe(503);
    expect((await readCredits(firstUser.cookie)).credits).toBe(3);

    generationMode = "success";
    const parallelGenerations = await Promise.all(
      Array.from({ length: 4 }, () =>
        app.inject({
          method: "POST",
          url: "/api/programs/generate",
          headers: { cookie: firstUser.cookie },
        }),
      ),
    );
    expect(parallelGenerations.filter((response) => response.statusCode === 201)).toHaveLength(3);
    expect(parallelGenerations.filter((response) => response.statusCode === 402)).toHaveLength(1);
    expect((await readCredits(firstUser.cookie)).credits).toBe(0);
  });

  async function firstUserId() {
    return findUserId(firstUser.email);
  }

  async function secondUserId() {
    return findUserId(secondUser.email);
  }

  async function findUserId(email: string) {
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.email, [email]))
      .limit(1);
    if (!user) throw new Error("The integration test user was not created.");
    return user.id;
  }

  async function readCredits(cookie: string) {
    return app.inject({
      method: "GET",
      url: "/api/billing/credits",
      headers: { cookie },
    }).then((response) => response.json() as Promise<{ credits: number }>);
  }
});
