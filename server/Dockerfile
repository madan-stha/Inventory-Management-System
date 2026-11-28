# syntax=docker/dockerfile:1
# Build context: repository root (needs the workspace lockfile and shared/).

FROM node:22-alpine AS base
# Prisma's query engine needs OpenSSL on Alpine.
RUN apk add --no-cache openssl
WORKDIR /app

# Workspace manifests only, so dependency layers are cached until they change.
FROM base AS manifests
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
# Root lifecycle hooks (Husky, building shared) are for local dev only; drop
# them so package install scripts (e.g. Prisma engine downloads) can still run.
RUN npm pkg delete scripts.prepare scripts.postinstall

# ── build: compile shared, server and the seed script ────────────────
FROM manifests AS build
RUN npm ci -w @inventory/shared -w server
COPY shared shared
COPY server server
RUN npm run build -w @inventory/shared \
 && cd server \
 && npx prisma generate \
 && npm run build \
 && npm run build:seed

# ── runtime: production dependencies + compiled output only ──────────
FROM manifests AS runtime
ENV NODE_ENV=production
RUN npm ci -w @inventory/shared -w server --omit=dev \
 && npm cache clean --force
COPY --from=build /app/shared/dist shared/dist
COPY server/prisma server/prisma
RUN cd server && npx prisma generate
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/server/dist-seed server/dist-seed
COPY server/docker-entrypoint.sh server/

WORKDIR /app/server
USER node
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:${PORT:-8000}/health || exit 1
ENTRYPOINT ["./docker-entrypoint.sh"]
