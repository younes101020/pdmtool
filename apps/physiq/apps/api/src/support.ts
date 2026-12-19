import { Resend } from "resend";

import type { SupportRequest } from "@physiq/shared";

import type { AppConfig } from "./config.js";



export const SUPPORT_RECIPIENT = "contact@younesfakallah.com";



export type SupportEmailRequest = SupportRequest & { userEmail: string };

export type SupportEmailSender = (request: SupportEmailRequest) => Promise<void>;



export function createSupportEmailSender(

  config: Pick<AppConfig, "RESEND_API_KEY" | "RESEND_FROM_EMAIL">,

): SupportEmailSender | null {

  if (!config.RESEND_API_KEY || !config.RESEND_FROM_EMAIL) return null;



  const resend = new Resend(config.RESEND_API_KEY);

  return async ({ subject, details, userEmail }) => {

    const { error } = await resend.emails.send({

      from: config.RESEND_FROM_EMAIL,

      to: SUPPORT_RECIPIENT,

      replyTo: userEmail,

      subject,

      text: `${details}\n\nE-mail du compte : ${userEmail}`,

    });

    if (error) {

      throw new Error(`Resend failed to send support email: ${error.message}`);

    }
  };

}
