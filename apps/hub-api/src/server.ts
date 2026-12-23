import { fromNodeHeaders } from "better-auth/node";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import cors from "@fastify/cors";
import { drizzle } from "drizzle-orm/node-postgres";
import Fastify from "fastify";
import pg from "pg";
import { accounts, sessions, users, verifications } from "./schema.js";

const databaseUrl = process.env.DATABASE_URL;
const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;
const hubOrigin = process.env.HUB_ORIGIN ?? "http://127.0.0.1:5174";
const physiqOrigin = process.env.PHYSIQ_ORIGIN ?? "http://127.0.0.1:5175";
const port = Number(process.env.API_PORT ?? "3100");

if (!databaseUrl || !secret || secret.length < 32 || !baseURL) {
  throw new Error("DATABASE_URL, BETTER_AUTH_URL and a 32-character BETTER_AUTH_SECRET are required.");
}

const pool = new pg.Pool({ connectionString: databaseUrl });
const db = drizzle(pool);
const auth = betterAuth({
  appName: "PDMMaxing",
  baseURL,
  basePath: "/api/auth",
  secret,
  trustedOrigins: [hubOrigin, physiqOrigin],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),
  emailAndPassword: { enabled: true, requireEmailVerification: false },
});

const app = Fastify({ logger: true });
app.register(cors, {
  origin: [hubOrigin, physiqOrigin],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"],
});

app.route({
  method: ["GET", "POST", "OPTIONS"],
  url: "/api/auth/*",
  handler: async (request, reply) => {
    const headers = fromNodeHeaders(request.headers);
    headers.delete("content-length");
    const body = request.method === "GET" || request.method === "HEAD" || request.body === undefined
      ? undefined
      : JSON.stringify(request.body);
    const requestInit: RequestInit = { method: request.method, headers };
    if (body !== undefined) requestInit.body = body;
    const response = await auth.handler(
      new Request(new URL(request.raw.url ?? "/api/auth", baseURL), requestInit),
    );
    const cookies = response.headers.getSetCookie();
    response.headers.forEach((value, key) => {
      if (key !== "set-cookie") reply.header(key, value);
    });
    if (cookies.length > 0) reply.header("set-cookie", cookies);
    reply.code(response.status);
    return reply.send(Buffer.from(await response.arrayBuffer()));
  },
});

app.get("/api/health", async () => ({ status: "ok" }));

try {
  await app.listen({ port, host: "127.0.0.1" });
} catch (error) {
  app.log.error(error);
  await pool.end();
  process.exitCode = 1;
}
