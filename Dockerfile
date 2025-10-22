# syntax=docker/dockerfile:1

# Multi-stage Dockerfile for NestJS + Prisma + pnpm
# Uses Debian (bookworm-slim) to avoid sharp/libvips hassles on Alpine

FROM node:20-bookworm-slim AS deps
WORKDIR /app

# Install system deps required to build native modules (sharp/libvips etc.)
RUN apt-get update && apt-get install -y --no-install-recommends \
		python3 \
		build-essential \
		make \
		g++ \
		pkg-config \
		libvips-dev \
		ca-certificates \
	&& rm -rf /var/lib/apt/lists/*

# Enable pnpm via corepack
RUN corepack enable && corepack prepare pnpm@8.15.6 --activate

# Only lockfile and manifest first for better layer caching
COPY package.json pnpm-lock.yaml ./

# Install all dependencies (dev included) for building
# Run with increased network timeout and capture verbose output to help debugging CI failures
RUN pnpm install --frozen-lockfile --network-timeout 600000 --reporter ndjson > /tmp/pnpm-install.log || (cat /tmp/pnpm-install.log && false)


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


# Runtime packages required by sharp and fonts for SVG/text rendering
RUN apt-get update && apt-get install -y --no-install-recommends \
		libvips-dev \
		fontconfig \
		fonts-dejavu \
		fonts-liberation \
		ca-certificates \
	&& rm -rf /var/lib/apt/lists/*

# Copy produced node_modules (including generated Prisma client) from builder
COPY --from=builder /app/node_modules ./node_modules

# Prisma schema (used by @prisma/client at runtime)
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

