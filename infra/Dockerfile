# syntax=docker/dockerfile:1.7

FROM docker.io/library/node:26.13.0-alpine3.24@sha256:8996bb5821d62a8fd9bb27c1cb07462f3fdce6e47d640c6a881ead0b064ce216 AS base
WORKDIR /app
ENV CI=true
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global "$(node -p 'require("./package.json").packageManager.split("+")[0]')"

FROM base AS deps
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

FROM deps AS build
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_ANON_KEY=""
ARG VITE_DB_SEARCH_PROXY_URL=""
ARG VITE_TURNSTILE_SITE_KEY=""
RUN apk add --no-cache chromium
COPY . .
RUN PUPPETEER_EXECUTABLE_PATH="$(command -v chromium-browser || command -v chromium)" \
    VITE_SUPABASE_URL="$VITE_SUPABASE_URL" \
    VITE_SUPABASE_ANON_KEY="$VITE_SUPABASE_ANON_KEY" \
    VITE_DB_SEARCH_PROXY_URL="$VITE_DB_SEARCH_PROXY_URL" \
    VITE_TURNSTILE_SITE_KEY="$VITE_TURNSTILE_SITE_KEY" \
    pnpm build \
    && node infra/container-csp.mjs > /app/chess-csp.conf \
    && rm -rf dist/.vite dist/_headers dist/_redirects

FROM deps AS development
COPY . .
EXPOSE 5173
CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "5173"]

FROM docker.io/library/nginx:1.30.6-alpine@sha256:583b7f2fce1cdb8da5ad5c39ebd3c33b98b87d493190e548bdee1fa8c619c311 AS production
LABEL org.opencontainers.image.title="ChessViewer" \
      org.opencontainers.image.description="Static ChessViewer build served by unprivileged nginx" \
      org.opencontainers.image.source="https://github.com/chessviewer-org/chess-viewer" \
      org.opencontainers.image.licenses="AGPL-3.0-only"
ENV NGINX_ENTRYPOINT_QUIET_LOGS=1
RUN rm -f /etc/nginx/conf.d/default.conf
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/chess-csp.conf /etc/nginx/conf.d/chess-csp.conf
COPY --from=build /app/dist /usr/share/nginx/html

RUN sed -i '/^user /d; s@^pid .*;@pid /tmp/nginx.pid;@; s@^error_log .*;@error_log /dev/stderr warn;@' /etc/nginx/nginx.conf \
    && chmod a+r /etc/nginx/conf.d/default.conf /etc/nginx/conf.d/chess-csp.conf \
    && chmod -R a+rX /usr/share/nginx/html \
    && nginx -t -c /etc/nginx/nginx.conf \
    && rm -rf /tmp/nginx*
USER nginx

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1

STOPSIGNAL SIGQUIT
CMD ["nginx", "-g", "daemon off;"]
