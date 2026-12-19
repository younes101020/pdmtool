import { describe, expect, it } from "vitest";
import {
  createGenerationPackCheckoutParams,
  GENERATION_PACK_AMOUNT,
  GENERATION_PACK_CREDITS,
  GENERATION_PACK_CURRENCY,
  GENERATION_PACK_DISCOUNT_PERCENT,
  GENERATION_PACK_ORIGINAL_AMOUNT,
} from "../src/billing.js";

describe("generation credit pack checkout", () => {
  it("uses a fixed one-time EUR price and three credits without accepting client pricing", () => {
    const checkout = createGenerationPackCheckoutParams(
      "user-123",
      "https://physiq.example",
    );
    expect(checkout.mode).toBe("payment");
    expect(checkout.payment_method_types).toEqual(["card"]);
    expect(checkout.line_items).toEqual([
      {
        price_data: {
          currency: GENERATION_PACK_CURRENCY,
          unit_amount: GENERATION_PACK_AMOUNT,
          product_data: {
            name: "Pack PHYSIQ — 3 programmes",
            description: `${GENERATION_PACK_CREDITS} générations de programme PHYSIQ, sans expiration`,
          },
        },
        quantity: 1,
      },
    ]);
    expect(checkout.metadata).toEqual({
      userId: "user-123",
      product: "generation_credit_pack",
    });
    expect(checkout.success_url).toBe("https://physiq.example/program?payment=success");
    expect(checkout.cancel_url).toBe("https://physiq.example/program?payment=cancelled");
  });

  it("locks the product price and pack size to the agreed values", () => {
    expect(GENERATION_PACK_ORIGINAL_AMOUNT).toBe(1299);
    expect(GENERATION_PACK_DISCOUNT_PERCENT).toBe(30);
    expect(GENERATION_PACK_AMOUNT).toBe(909);
    expect(GENERATION_PACK_CURRENCY).toBe("eur");
    expect(GENERATION_PACK_CREDITS).toBe(3);
  });
});
