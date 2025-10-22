# syntax=docker/dockerfile:1

# Multi-stage Dockerfile for NestJS + Prisma + pnpm
# Uses Debian (bookworm-slim) to avoid sharp/libvips hassles on Alpine

FROM node:20-bookworm-slim AS deps
WORKDIR /app

# Enable pnpm via corepack
RUN corepack enable && corepack prepare pnpm@8.15.6 --activate

# Only lockfile and manifest first for better layer caching
COPY package.json pnpm-lock.yaml ./

# Install all dependencies (dev included) for building
RUN pnpm install --frozen-lockfile


FROM node:20-bookworm-slim AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@8.15.6 --activate

COPY --from=deps /app/node_modules ./node_modules
COPY package.json pnpm-lock.yaml nest-cli.json tsconfig*.json ./
COPY prisma ./prisma
COPY src ./src
COPY public ./public
COPY src/assets ./assets

# Generate Prisma Client for build-time type safety (safe without DB)
RUN pnpm prisma generate

# Build NestJS (outputs to /app/dist)
RUN pnpm build


FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Minimal fonts for SVG/text rendering used by sharp
RUN apt-get update && apt-get install -y --no-install-recommends \
		fontconfig fonts-dejavu fonts-liberation ca-certificates \
	&& rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@8.15.6 --activate

COPY package.json pnpm-lock.yaml ./

# Install only production dependencies
RUN pnpm install --frozen-lockfile --prod

# Prisma schema (used by @prisma/client postinstall and tooling)
COPY prisma ./prisma

# Static/public assets and any runtime assets used by the app
COPY public ./public
COPY src/assets ./assets

# Compiled application
COPY --from=builder /app/dist ./dist

# Expose NestJS default port
EXPOSE 3000

# NOTE: Run migrations separately (e.g., docker-compose) or override CMD to
# `pnpm prisma migrate deploy && node dist/main.js` if prisma CLI is present.
CMD ["node", "dist/main.js"]

