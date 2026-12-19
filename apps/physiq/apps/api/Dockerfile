FROM node:22-alpine AS build
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@12.21.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/physiq/package.json apps/physiq/package.json
COPY apps/physiq/apps/api/package.json apps/physiq/apps/api/package.json
COPY apps/physiq/apps/web/package.json apps/physiq/apps/web/package.json
COPY apps/physiq/packages/shared/package.json apps/physiq/packages/shared/package.json
RUN pnpm install --frozen-lockfile

COPY apps/physiq/tsconfig.base.json apps/physiq/tsconfig.base.json
COPY apps/physiq/apps/api apps/physiq/apps/api
COPY apps/physiq/packages/shared apps/physiq/packages/shared
RUN pnpm --filter @physiq/api build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/apps/physiq/apps/api/node_modules /app/apps/physiq/apps/api/node_modules
COPY --from=build /app/apps/physiq/apps/api/dist /app/apps/physiq/apps/api/dist
COPY apps/physiq/apps/api/drizzle /app/apps/physiq/apps/api/drizzle

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["sh", "-c", "node apps/physiq/apps/api/dist/db/migrate.js && node apps/physiq/apps/api/dist/server.js"]
