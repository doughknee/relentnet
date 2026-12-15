# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/marketing/package.json apps/marketing/package.json

# motion-plus resolves from Motion's private registry. Coolify supplies build
# variables as --build-arg (not compose secrets), so auth arrives as an ARG.
# Safe for the shipped image: this build stage is discarded and the runtime
# stage's history never contains the token — it persists only in the build
# host's local cache. The guard turns a missing token into a clear error
# instead of npm's misleading "invalid token" E401.
ARG MOTION_TOKEN
RUN test -n "$MOTION_TOKEN" || { echo "MOTION_TOKEN build arg missing" >&2; exit 1; } && \
    npm config set "//api.motion.dev/npm/:_authToken" "$MOTION_TOKEN" && \
    npm ci && \
    node -e "require.resolve('motion-plus/react')" && \
    npm config delete "//api.motion.dev/npm/:_authToken"

COPY . .
# Public GlitchTip/Sentry DSN, inlined into the client bundle by Vite. Empty
# (the default) builds a site with error reporting off.
ARG VITE_SENTRY_DSN
ARG SOURCE_COMMIT=""
ARG SENTRY_RELEASE=""
ARG VITE_UMAMI_WEBSITE_ID
# vite-node (sitemap step) starts a Vite server that registers file watchers.
# On a shared-kernel VPS the host's fs.inotify.max_user_instances pool (128,
# counted per-uid across every container on the box) can be exhausted by
# other services, and inotify_init then fails with EMFILE — reproducible on
# the Coolify host, not on an isolated Docker Desktop VM even at soft-1024.
# CHOKIDAR_USEPOLLING makes the watcher stat-poll instead: zero inotify use,
# host-state-independent. The fail-soft ulimit raise covers the plain
# fd-exhaustion variant of the same error.
RUN ulimit -n 65535 2>/dev/null; \
    VITE_SENTRY_RELEASE="${SENTRY_RELEASE:-$SOURCE_COMMIT}" \
    CHOKIDAR_USEPOLLING=1 npm run build -w @relentnet/marketing

FROM nginx:1.27-alpine AS runtime
COPY apps/marketing/nginx.conf /etc/nginx/conf.d/default.conf
# SPA-mode build emits the static client into dist/client (the dist/server
# bundle is only used at build time for prerendering — not shipped).
COPY --from=build /app/apps/marketing/dist/client /usr/share/nginx/html

EXPOSE 80
# Traefik routes only to healthy containers, so the first check must come quickly after start.
HEALTHCHECK --interval=5s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
