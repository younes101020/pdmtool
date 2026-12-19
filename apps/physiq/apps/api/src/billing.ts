import Stripe from "stripe";
import { z } from "zod";
import { and, eq, gt, sql } from "drizzle-orm";
import type { TrainingProgram } from "@physiq/shared";
import type { AppConfig } from "./config.js";
import type { createDatabase } from "./db/client.js";
import {
  generationCreditBalances,
  generationCreditPurchases,
  trainingPrograms,
  users,
} from "./db/schema.js";

export const GENERATION_PACK_ORIGINAL_AMOUNT = 1299;
export const GENERATION_PACK_DISCOUNT_PERCENT = 30;
export const GENERATION_PACK_AMOUNT = Math.round(
  GENERATION_PACK_ORIGINAL_AMOUNT * (1 - GENERATION_PACK_DISCOUNT_PERCENT / 100),
);
export const GENERATION_PACK_CURRENCY = "eur";
export const GENERATION_PACK_CREDITS = 3;
export const GENERATION_PACK_PRODUCT_NAME = "Pack PHYSIQ — 3 programmes";

const checkoutMetadataSchema = z.object({
  userId: z.string().min(1),
  product: z.literal("generation_credit_pack"),
});

type Database = ReturnType<typeof createDatabase>["db"];

export function createStripeClient(config: AppConfig): Stripe | null {
  return config.STRIPE_SECRET_KEY ? new Stripe(config.STRIPE_SECRET_KEY) : null;
}

export function createGenerationPackCheckoutParams(
  userId: string,
  webAppUrl: string,
): Stripe.Checkout.SessionCreateParams {
  return {
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: GENERATION_PACK_CURRENCY,
          unit_amount: GENERATION_PACK_AMOUNT,
          product_data: {
            name: GENERATION_PACK_PRODUCT_NAME,
            description: `${GENERATION_PACK_CREDITS} générations de programme PHYSIQ, sans expiration`,
          },
        },
        quantity: 1,
      },
    ],
    client_reference_id: userId,
    metadata: {
      userId,
      product: "generation_credit_pack",
    },
    success_url: new URL("/program?payment=success", webAppUrl).toString(),
    cancel_url: new URL("/program?payment=cancelled", webAppUrl).toString(),
  };
}

export async function grantPaidCheckoutCredits(
  db: Database,
  checkout: Stripe.Checkout.Session,
): Promise<"granted" | "duplicate" | "ignored"> {
  if (
    checkout.mode !== "payment" ||
    checkout.payment_status !== "paid" ||
    checkout.amount_total !== GENERATION_PACK_AMOUNT ||
    checkout.currency !== GENERATION_PACK_CURRENCY
  ) {
    return "ignored";
  }
  const metadata = checkoutMetadataSchema.safeParse(checkout.metadata);
  if (!metadata.success) return "ignored";

  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, metadata.data.userId))
      .limit(1);
    if (!user) return "ignored";

    const [purchase] = await tx
      .insert(generationCreditPurchases)
      .values({
        userId: metadata.data.userId,
        checkoutSessionId: checkout.id,
        paymentIntentId:
          typeof checkout.payment_intent === "string" ? checkout.payment_intent : null,
        amountTotal: GENERATION_PACK_AMOUNT,
        currency: GENERATION_PACK_CURRENCY,
        creditsGranted: GENERATION_PACK_CREDITS,
      })
      .onConflictDoNothing({
        target: generationCreditPurchases.checkoutSessionId,
      })
      .returning({ id: generationCreditPurchases.id });

    if (!purchase) return "duplicate";

    await tx
      .insert(generationCreditBalances)
      .values({
        userId: metadata.data.userId,
        credits: GENERATION_PACK_CREDITS,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: generationCreditBalances.userId,
        set: {
          credits: sql`${generationCreditBalances.credits} + ${GENERATION_PACK_CREDITS}`,
          updatedAt: new Date(),
        },
      });
    return "granted";
  });
}

export async function persistProgramWithCredit(
  db: Database,
  userId: string,
  programJson: TrainingProgram,
) {
  return db.transaction(async (tx) => {
    const [balance] = await tx
      .update(generationCreditBalances)
      .set({
        credits: sql`${generationCreditBalances.credits} - 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(generationCreditBalances.userId, userId),
          gt(generationCreditBalances.credits, 0),
        ),
      )
      .returning({ userId: generationCreditBalances.userId });

    if (!balance) return null;

    const [saved] = await tx
      .insert(trainingPrograms)
      .values({ userId, programJson })
      .returning();
    return saved ?? null;
  });
}
