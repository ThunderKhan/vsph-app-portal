FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src

# A fake, loopback-only datasource is used solely for offline Prisma client
# generation during build. Runtime credentials are injected by Compose.
RUN PORTAL_MODE=local PORTAL_DATABASE_URL=mysql://build:build@127.0.0.1:3306/vsph_portal_build npm ci \
    && PORTAL_MODE=local PORTAL_DATABASE_URL=mysql://build:build@127.0.0.1:3306/vsph_portal_build npm run build \
    && npm cache clean --force
COPY scripts ./scripts
RUN chown -R node:node /app
USER node
ENV NODE_ENV=production
EXPOSE 8000
CMD ["node", "src/server.js"]
