import { beforeEach, describe, expect, it, vi } from "vitest";

import { supportRequestSchema, supportSubjectOptions } from "@physiq/shared";

import { createSupportEmailSender, SUPPORT_RECIPIENT } from "../src/support.js";



const { sendEmail } = vi.hoisted(() => ({ sendEmail: vi.fn() }));



vi.mock("resend", () => ({

  Resend: vi.fn(() => ({ emails: { send: sendEmail } })),

}));



describe("support request validation", () => {

  it("accepts configured subjects and trims required message details", () => {

    expect(

      supportRequestSchema.parse({

        subject: supportSubjectOptions[0],

        details: "  Je ne peux pas générer mon programme.  ",

      }),

    ).toEqual({

      subject: supportSubjectOptions[0],

      details: "Je ne peux pas générer mon programme.",

    });
  });



  describe("Resend support email sender", () => {

    beforeEach(() => {

      sendEmail.mockReset();

    });



    it("sends the selected subject and details to the configured support address", async () => {

      sendEmail.mockResolvedValue({ data: { id: "email_test" }, error: null });

      const sender = createSupportEmailSender({

        RESEND_API_KEY: "re_test_key",

        RESEND_FROM_EMAIL: "contact@younesfakallah.com",

      });



      await sender!({

        subject: supportSubjectOptions[0],

        details: "I still have credits but cannot generate.",

        userEmail: "athlete@example.test",

      });



      expect(sendEmail).toHaveBeenCalledWith({

        from: "contact@younesfakallah.com",

        to: SUPPORT_RECIPIENT,

        replyTo: "athlete@example.test",

        subject: supportSubjectOptions[0],

        text: "I still have credits but cannot generate.\n\nE-mail du compte : athlete@example.test",

      });

    });



    it("does not configure delivery without both Resend settings", () => {

      expect(createSupportEmailSender({ RESEND_API_KEY: "", RESEND_FROM_EMAIL: "" })).toBeNull();

    });



    it("raises provider errors so the API does not report a false success", async () => {

      sendEmail.mockResolvedValue({ data: null, error: { message: "Domain not verified" } });

      const sender = createSupportEmailSender({

        RESEND_API_KEY: "re_test_key",

        RESEND_FROM_EMAIL: "contact@younesfakallah.com",

      });



      await expect(

        sender!({

          subject: supportSubjectOptions[0],

          details: "Test",

          userEmail: "athlete@example.test",

        }),

      ).rejects.toThrow("Domain not verified");

    });

  });



  it("rejects unknown subjects, blank details, and oversized messages", () => {

    expect(

      supportRequestSchema.safeParse({ subject: "Unknown", details: "Message" }).success,

    ).toBe(false);

    expect(

      supportRequestSchema.safeParse({ subject: supportSubjectOptions[0], details: "  " }).success,

    ).toBe(false);

    expect(

      supportRequestSchema.safeParse({

        subject: supportSubjectOptions[0],

        details: "x".repeat(5001),

      }).success,

    ).toBe(false);

  });

});
