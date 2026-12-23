FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.21.0 --activate
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter pdmmaxing-hub-api build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/hub-api/dist ./apps/hub-api/dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/hub-api/node_modules ./apps/hub-api/node_modules
USER node
EXPOSE 3100
CMD ["node", "apps/hub-api/dist/server.js"]
