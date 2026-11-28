# syntax=docker/dockerfile:1
# Build context: repository root (needs the workspace lockfile and shared/).

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── build ────────────────────────────────────────────────────────────
FROM base AS build
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
# Root lifecycle hooks (Husky, building shared) are for local dev only.
RUN npm pkg delete scripts.prepare scripts.postinstall \
 && npm ci -w @inventory/shared -w client

# NEXT_PUBLIC_* values are inlined into the browser bundle at build time.
# The browser calls the API from the host, hence localhost.
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL

COPY shared shared
COPY client client
RUN npm run build -w @inventory/shared && npm run build -w client

# ── runtime: standalone server only ──────────────────────────────────
FROM base AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/client/.next/standalone ./
COPY --from=build --chown=node:node /app/client/.next/static ./client/.next/static
COPY --from=build --chown=node:node /app/client/public ./client/public
USER node
EXPOSE 3000
CMD ["node", "client/server.js"]
