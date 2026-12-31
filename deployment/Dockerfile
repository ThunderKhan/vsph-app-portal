FROM node:24-bookworm-slim AS web
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN PORTAL_DEPLOYMENT=edge npm run build

FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci && npm cache clean --force
COPY backend/prisma.config.ts ./
COPY backend/prisma ./prisma
COPY backend/src ./src
COPY backend/scripts ./scripts
RUN PORTAL_MODE=local PORTAL_DATABASE_URL=postgresql://build:build@127.0.0.1:5432/vsph_portal_build npm run build
COPY --from=web /build/dist /app/web
RUN chown -R node:node /app
USER node
ENV NODE_ENV=production PORTAL_WEB_DIR=/app/web
EXPOSE 10000
CMD ["sh","-ec","node scripts/deploy-migrate.js && unset PORTAL_MIGRATION_DATABASE_URL PORTAL_PENDING_OWNER_EMAIL && exec node src/server.js"]
