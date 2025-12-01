# syntax=docker/dockerfile:1

# Multi-stage Dockerfile for NestJS + Prisma + pnpm
# Uses Debian (bookworm-slim) to avoid sharp/libvips hassles on Alpine

FROM node:20-bookworm-slim AS deps
LABEL org.opencontainers.image.source="https://github.com/martinez-gabriel/tickets-backend"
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


FROM deps AS builder
WORKDIR /app

# Copy package manifests and install dependencies for the target platform
COPY package.json pnpm-lock.yaml nest-cli.json tsconfig*.json ./
RUN pnpm install --frozen-lockfile

COPY prisma ./prisma
COPY src ./src
COPY public ./public
COPY src/assets ./assets

RUN pnpm prisma generate
RUN pnpm build


FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends \
		libvips-dev \
		fontconfig \
		fonts-dejavu \
		fonts-liberation \
		ca-certificates \
	&& rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/node_modules ./node_modules
COPY prisma ./prisma
COPY public ./public
COPY src/assets ./assets
COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/main.js"]
