# Self-Hosting

ChessViewer builds to static files, so any web server can serve `dist/`. This guide covers the production container in `infra/`. To run the development server, see [CONTRIBUTING.md](../../CONTRIBUTING.md#setup).

---

## Podman on Linux

Run the production container with rootless Podman. The launcher binds to localhost, checks readiness and prints the URL.

```bash
cd infra
./chess-viewer up                     # build and run at http://localhost:3000
./chess-viewer start                  # start with the existing container or image
./chess-viewer restart                # restart the existing container
./chess-viewer logs                   # follow request and error logs
./chess-viewer down                   # remove the local container
```

`PORT=8081 ./chess-viewer up` selects a different host port. After a successful build, `up` replaces the launcher-managed `chess-viewer-local` container.

## Compose

Run from the repository root.

```bash
docker compose -f infra/docker-compose.yml up --build -d web
docker compose -f infra/docker-compose.yml --profile dev up --build dev
infra/smoke-test.sh http://127.0.0.1:3000
```

`web` listens on `127.0.0.1:3000` by default; set `CHESS_VIEWER_BIND` and `CHESS_VIEWER_PORT` to change it.

Accounts, cloud sync and database search need the public client settings at build time: export `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_DB_SEARCH_PROXY_URL` and `VITE_TURNSTILE_SITE_KEY` before `up --build`; without them those features are unavailable. The backend is described in [Database](DATABASE.md).

The container runs nginx as an unprivileged user on a read-only filesystem with all capabilities dropped, answers only `GET` and `HEAD`, and its base images are pinned by digest and kept current by Dependabot. `infra/smoke-test.sh` checks routes, methods and security headers; CI runs it against every image change.

---

_Last updated: December 2026_
