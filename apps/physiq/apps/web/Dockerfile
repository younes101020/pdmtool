FROM node:22-alpine AS build
WORKDIR /app

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN corepack enable && corepack prepare pnpm@12.21.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/physiq/package.json apps/physiq/package.json
COPY apps/physiq/apps/api/package.json apps/physiq/apps/api/package.json
COPY apps/physiq/apps/web/package.json apps/physiq/apps/web/package.json
COPY apps/physiq/packages/shared/package.json apps/physiq/packages/shared/package.json
RUN pnpm install --frozen-lockfile

COPY apps/physiq/tsconfig.base.json apps/physiq/tsconfig.base.json
COPY apps/physiq/apps/web apps/physiq/apps/web
COPY apps/physiq/packages/shared apps/physiq/packages/shared
RUN pnpm --filter @physiq/web build

FROM nginx:1.27-alpine AS runtime
COPY apps/physiq/apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/physiq/apps/web/dist /usr/share/nginx/html
EXPOSE 80
