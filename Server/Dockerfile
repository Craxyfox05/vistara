# ── Stage 1: build React client ─────────────────────────────────────
FROM node:20-alpine AS client-build
WORKDIR /app/Client
COPY Client/package.json Client/package-lock.json ./
RUN npm ci
COPY Client/ ./
ENV VITE_API_BASE=/api
RUN npm run build

# ── Stage 2: production API + static SPA ────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

COPY Server/package.json Server/package-lock.json ./Server/
WORKDIR /app/Server
RUN npm ci --omit=dev

COPY Server/ ./
COPY --from=client-build /app/Client/dist /app/Client/dist

ENV NODE_ENV=production \
    SERVE_CLIENT=true \
    HOST=0.0.0.0 \
    PORT=5000 \
    TRUST_PROXY=true \
    LOG_CONSOLE=true

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/health || exit 1

CMD ["node", "server.js"]
