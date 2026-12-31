FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci && npm cache clean --force

COPY prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src

# A fake, loopback-only datasource is used solely for offline Prisma client
# generation during build. Runtime credentials are injected by Compose.
RUN PORTAL_MODE=local PORTAL_DATABASE_URL=postgresql://build:build@127.0.0.1:5432/vsph_portal_build npm run build
COPY scripts ./scripts
RUN chown -R node:node /app
USER node
ENV NODE_ENV=production
EXPOSE 8000
CMD ["node", "src/server.js"]
