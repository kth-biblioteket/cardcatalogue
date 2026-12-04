# Production image for cardcatalogue, used by docker-compose.yml. Not used for
# local dev, see Dockerfile-dev and docker-compose-dev.yml for that.
#
# The Node version is pinned to an exact patch and matches .nvmrc,
# package.json's "engines" and Dockerfile-dev. Bump all of them together.
# Same layout as publicomtools (multi-stage prod-deps pattern, no layer-doubling chown).

# ---- deps: install once, reused by the builder stage ----
FROM ghcr.io/kth-biblioteket/node:22.23.2-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- prod-deps: runtime dependencies only. `prisma` and `dotenv` are regular
# dependencies since `prisma migrate deploy` runs at container start. ----
FROM ghcr.io/kth-biblioteket/node:22.23.2-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
# Nexts kompilator (SWC) finns i två varianter; på Alpine används bara musl.
RUN npm ci --omit=dev && rm -rf node_modules/@next/swc-*-gnu

# ---- builder: generate the Prisma client and build the Next.js app ----
FROM ghcr.io/kth-biblioteket/node:22.23.2-alpine AS builder
WORKDIR /app
# Baked into the build (see next.config.ts). Must match the Traefik PathPrefix
# this image is deployed behind (PATHPREFIX in docker-compose.yml).
ARG BASE_PATH=""
ENV BASE_PATH=${BASE_PATH}
# Only so prisma.config.ts's env("DATABASE_URL") validation passes; `prisma
# generate` and `next build` never connect to a database.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build && rm -rf .next/cache

# ---- runner ----
FROM ghcr.io/kth-biblioteket/node:22.23.2-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# DATA_DIR: rådata (bilder, OCR, JSON). Monteras som skrivskyddad bind mount.
ENV DATA_DIR=/data
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

COPY --from=prod-deps --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/next.config.ts ./next.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
# Statiska filer (logotypen i public/img). `next start` serverar dem från public/, inte från .next.
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/src/generated ./src/generated
# Importskriptet (scripts/import.ts) körs i containern mot /data; tsx är en vanlig dependency
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/src/lib/catalogues.ts ./src/lib/catalogues.ts

COPY --chown=nextjs:nodejs --chmod=755 docker-entrypoint.sh ./

USER nextjs
EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
