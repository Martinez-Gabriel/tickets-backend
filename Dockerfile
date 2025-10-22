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

# Install a known pnpm version globally to avoid corepack/version mismatches
RUN npm install -g pnpm@9

# Note: we intentionally do NOT run `pnpm install` here. We'll run it in the
# builder stage (which is based on this image) so node_modules are generated
# for the target architecture instead of being copied from a potentially
# different-arch layer.


FROM deps AS builder
WORKDIR /app

# Copy package manifests and install dependencies for the target platform
COPY package.json pnpm-lock.yaml nest-cli.json tsconfig*.json ./
RUN pnpm install --frozen-lockfile

# Now copy source and prisma schema so prisma generate runs with the
# freshly-installed @prisma/client and platform-correct engines.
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

