# --- Build Stage ---
FROM node:20-alpine AS builder

WORKDIR /app

# Install build tools necessary for some node_modules
RUN apk update && apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json ./

# Install all dependencies (including dev)
RUN npm ci

# Copy the rest of the app source
COPY . .

# Generate Prisma/Drizzle items (if applicable) and build Nest application
RUN npm run build

# --- Runtime Stage ---
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Copy package files again
COPY package.json package-lock.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built code from builder
COPY --from=builder /app/dist ./dist

# Copy drizzle migrations if you need to run them at runtime
COPY --from=builder /app/drizzle ./drizzle

# Copy the .env logic if you use any runtime seeder scripts
# COPY --from=builder /app/.env ./.env

EXPOSE 4000

# Start the application
CMD ["npm", "run", "start:prod"]
