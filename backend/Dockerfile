
# ==========================================
# BUILD STAGE
# ==========================================
FROM node:20-slim AS builder

WORKDIR /app

# Install OpenSSL and certificates
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY backend/package*.json ./

# Install dependencies
RUN npm ci

# Copy backend source code
COPY backend/ ./

# Generate Prisma Client
RUN npx prisma generate

# Build NestJS application
RUN npm run build


# ==========================================
# PRODUCTION STAGE
# ==========================================
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

# Install OpenSSL for Prisma runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy node_modules
COPY --from=builder /app/node_modules ./node_modules

# Copy compiled NestJS application
COPY --from=builder /app/dist ./dist

# Copy package configuration
COPY --from=builder /app/package*.json ./

# Copy Prisma schema
COPY --from=builder /app/prisma ./prisma

# Application port
EXPOSE 3000

# Start NestJS
CMD ["node", "dist/src/main.js"]
