# --- Build stage -------------------------------------------------------
# Node 24 (active LTS). Vite 8 / Rolldown require Node ^20.19 || >=22.12;
# the old 20.18 pin was below that floor, so npm silently skipped the
# platform-specific @rolldown/binding-* optional dependency and the build
# could not find its native bundler. (Node 20 itself is EOL as of 2026-04.)
FROM node:24.23-bookworm-slim AS build
WORKDIR /app

# Install from the committed lockfile with `npm ci`, never a bare
# `npm install`. Resolving a fresh tree on every build made the image
# non-reproducible and tripped npm 10.8's arborist crash
# ("Cannot read properties of null (reading 'edgesOut')"), which is what
# broke the docker CI job on main. With a supported Node version, the
# lockfile's @rolldown/binding-* entries let `npm ci` pick the right native
# binding for whatever architecture builds the image (x64, arm64, ...), so
# the old hardcoded linux-x64 install is gone.
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# --- Runtime stage -------------------------------------------------------
# nginx-unprivileged: runs as a non-root user (uid 101) and listens on 8080
# by default, so no extra USER/port juggling is needed here.
FROM nginxinc/nginx-unprivileged:1.31-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=5s \
    CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
