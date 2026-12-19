import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { AppConfig } from "./config.js";
import type { createDatabase } from "./db/client.js";
import {
  accounts,
  sessions,
  users,
  verifications,
} from "./db/schema.js";

export function createAuth(config: AppConfig, database: ReturnType<typeof createDatabase>["db"]) {
  return betterAuth({
    appName: "PHYSIQ",
    baseURL: config.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: config.BETTER_AUTH_SECRET,
    trustedOrigins: [config.WEB_ORIGIN],
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    advanced: {
      useSecureCookies: config.BETTER_AUTH_URL.startsWith("https://"),
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.BETTER_AUTH_URL.startsWith("https://"),
      },
    },
  });
}
