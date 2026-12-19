# PHYSIQ

PHYSIQ is a private, installable strength-training PWA. The monorepo contains a React/Vite client, a Fastify REST API, and shared Zod schemas.

## Local development

Requirements: Node.js 22+, pnpm, and Docker Compose.

1. Copy `.env.example` to `.env`.
2. Generate a local authentication secret with `openssl rand -base64 32` and put it in `BETTER_AUTH_SECRET`.
3. Start the local database and S3-compatible test service with `docker compose up -d`.
4. Install dependencies and apply the database migration:

   ```sh
   pnpm install
   pnpm --dir apps/physiq run db:migrate
   ```

5. Since PHYSIQ is integrated in the PDMMaxing monorepo, start it from the PDMMaxing root with `pnpm dev:physiq`, or from `apps/physiq` with `pnpm dev`. Open `http://127.0.0.1:5175`.

PostgreSQL is exposed on port `5433` to avoid taking over the common `5432` port. The local object service is exposed on `9090`. Local development uses Adobe S3Mock because MinIO's public image registry was inaccessible in this environment; it implements the S3 operations used by the app and is for development/testing only. Production remains S3-compatible and must use a private bucket with short-lived signed URLs.

## Environment configuration

`OPENAI_API_KEY` is optional for login, profile and photo workflows. Add a valid OpenAI API key to enable program generation. The server reports a configuration error instead of returning a fake program when the key is missing.

## One-time program credits

One Stripe Checkout purchase costs **€9.09** (30% off the original €12.99 price) and adds **3 successful program generations** to the account, with no expiry. This is the permanent price for new purchases and covers the first program and two regenerations. Existing credits and purchases are unchanged. Failed AI calls, invalid output, and failed database writes do not consume credits. Repeated webhook delivery cannot add the same purchase twice.

To test payments:

1. Set `STRIPE_SECRET_KEY` to a Stripe test secret (`sk_test_...`) in `.env`.
2. Start the development app, then run `stripe listen --forward-to localhost:3000/api/billing/webhook`.
3. Copy the listener signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET` in `.env`, then restart the API.
4. Use Stripe's test card `4242 4242 4242 4242` with a future expiry and any CVC to complete Checkout.

The browser return URL never grants credits. Only a signature-verified, paid `checkout.session.completed` event for the fixed €9.09 EUR product grants the pack. In production, configure the same webhook URL as a Stripe HTTPS endpoint and use live keys. Keep both Stripe secrets server-side. `WEB_APP_URL` must be the public frontend origin used for Checkout success/cancel returns.

For production, set:

- `DATABASE_URL` to PostgreSQL.
- `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters.
- `BETTER_AUTH_URL` and `WEB_ORIGIN` to the deployed HTTPS API and web origins.
- `OPENAI_API_KEY` and, if desired, `OPENAI_MODEL`.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` for one-time payments.
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and `S3_REGION` for a private S3-compatible bucket. Grant only the bucket operations required by the API.
- `VITE_API_URL` to the browser-reachable API URL when building the web app.
- `WEB_APP_URL` to the browser-reachable frontend URL used by Stripe Checkout redirects.

The S3Mock endpoint does not enforce credentials. The example access/secret values are dummy local values and must not be used in production. Never commit `.env` or real service credentials.

## Docker

For a local containerized app, first create `.env`, generate `BETTER_AUTH_SECRET`, and set `WEB_ORIGIN=http://localhost:8080`. Then run:

```sh
docker compose --profile app up --build
```

The API container applies migrations before starting. The web container is served by Nginx with SPA route fallback. Production deployments must terminate HTTPS at the hosting platform or reverse proxy and set `VITE_API_URL`, `BETTER_AUTH_URL`, and `WEB_ORIGIN` to the deployed origins.

## Production VPS with Docker Compose

The development `docker-compose.yml` uses S3Mock and local-only URLs. Do not expose it as a production deployment. For a VPS, use `docker-compose.prod.yml`; it keeps PostgreSQL private, excludes S3Mock, and binds the web/API ports to loopback for a host-based HTTPS reverse proxy.

1. Point a DNS record for your domain to the VPS and install a host-based reverse proxy such as Caddy.
2. Create the production environment file and generate unique secrets:

   ```sh
   cp .env.production.example .env.production
   chmod 600 .env.production
   openssl rand -hex 32
   openssl rand -base64 32
   ```

   Put the first value in `POSTGRES_PASSWORD` and the second in `BETTER_AUTH_SECRET`. Edit `PUBLIC_URL`, and provide real OpenAI, Stripe, and private S3-compatible bucket settings. Do not use the example Stripe or S3 values.
3. Configure the S3-compatible endpoint with HTTPS and a private bucket. Its endpoint must be reachable by users' browsers for short-lived signed photo previews, as well as by the API container.
4. Start the production stack:

   ```sh
   docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
   docker compose --env-file .env.production -f docker-compose.prod.yml ps
   docker compose --env-file .env.production -f docker-compose.prod.yml logs -f api web
   ```

   The API container applies Drizzle migrations before starting. PostgreSQL is not published to the host; its data persists in a named Docker volume. Back up that volume/database before upgrades.
5. Configure Caddy on the host to route the same public origin to the loopback-bound containers:

   ```caddy
   physiq.example.com {
     handle /api/* {
       reverse_proxy 127.0.0.1:3000
     }
     handle {
       reverse_proxy 127.0.0.1:8080
     }
   }
   ```

   Replace the example hostname with the `PUBLIC_URL` hostname. Caddy obtains and renews HTTPS certificates automatically. Allow inbound ports 80/443; keep ports 3000, 5432, and 8080 inaccessible externally.
6. In Stripe, configure the production webhook as `https://your-domain/api/billing/webhook` and set its signing secret in `STRIPE_WEBHOOK_SECRET`.
7. For support email, verify `younesfakallah.com` in Resend, add its DNS records, and set `RESEND_API_KEY` plus `RESEND_FROM_EMAIL=contact@younesfakallah.com` in `.env.production`. The support form sends messages to `contact@younesfakallah.com`; restart the API after changing these values.

To redeploy after pulling an update, rerun the `up -d --build` command. To stop the application without deleting persistent data, run `docker compose --env-file .env.production -f docker-compose.prod.yml down`.

## Checks

```sh
npm run typecheck
npm test
npm run build
```

Tests cover shared profile/program schemas, image signature checks, AI output validation, and the production PWA manifest/offline assets. The service worker precaches static assets only; it does not register runtime caching for API responses, photos, or programs.

The API integration tests additionally exercise authentication, ownership isolation, S3-backed uploads, and server-side file limits against a running local PostgreSQL/S3Mock instance:

```sh
npm run test:integration --workspace=@physiq/api
```

They use the configuration from `.env` and require `docker compose up -d` first.
