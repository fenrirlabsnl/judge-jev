# Production-style image: `next build` with standalone output, run as a non-root user.
# Used by `task up` (docker-compose.yml, profile "app"); local development runs `next dev` on the host instead.

FROM node:26-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# For the migrate service: migrations, the setup script, and the seed it falls back to.
COPY --chown=node:node db/migrations ./db/migrations
COPY --chown=node:node db/setup.mjs ./db/setup.mjs
COPY --chown=node:node src/lib/seed.ts ./src/lib/seed.ts
# The app bundles postgres.js, so standalone output leaves it out; setup.mjs imports it directly (it has no dependencies).
COPY --from=deps --chown=node:node /app/node_modules/postgres ./node_modules/postgres
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --retries=10 \
  CMD node -e "fetch('http://localhost:3000/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "server.js"]
