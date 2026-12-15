# Security Policy

## Supported Versions

ChessViewer is a web application — only the code running at [chessvision.org](https://chessvision.org) is actively maintained. There are no versioned releases; the `master` branch is always the current production deployment. Self-hosted deployments should track `master`.

---

## Security Architecture

### Client-Side Processing

Board rendering, image export and engine analysis run in the browser. Stockfish and Popeye run as WebAssembly workers; no position is sent to an analysis server.

- No tracking cookies or telemetry; visits are counted in aggregate with cookieless Cloudflare Web Analytics
- Orthodox FEN is capped at 93 characters, Fairy FEN at 93 + 3 characters per square and Popeye compositions at 32,768 characters before parsing
- localStorage and Supabase responses are parsed with `safeJSONParse` to prevent prototype pollution
- FEN strings and hex colours are sanitized at input boundaries (`sanitizeInput`, `sanitizeHexColor`)
- Imported files are size-capped (Popeye/FEN files 1 MB, LaTeX projects 5 MB, history backups 64 MB) and validated before use
- LaTeX output escapes free text and only lets FEN characters from an allowlist reach the markup
- Share links keep the position in the URL fragment (`#position=`), which browsers do not send to servers

### Database Search

Searching Lichess and ChessDB is the only feature that sends a position off the device without an account:

- The browser requests a Cloudflare Turnstile token, then calls a Cloudflare Worker (`cloudflare/db-search-proxy.js`) that forwards to a Supabase Edge Function
- The Edge Function stores the client IP only as an HMAC-SHA-256 hash (with the user agent) to remember verification for 24 hours and to rate-limit requests; unused entries are pruned after 180 days
- The hash keys come from the `IP_HASH_SECRET` and `SESSION_HASH_SECRET` function secrets. Without them the functions fail the request rather than hash with a public default key
- Search results are cached by board placement for 7 days and are not linked to an account
- Fairy and Popeye positions are never sent

### Optional Cloud Sync

Users may sign in to enable cross-device sync. When cloud sync is active:

- Data is stored in Supabase with row-level security (RLS) enabled on every table — rows are scoped to the authenticated user; one account cannot read another's data
- History sync, recovery codes and account deletion run through RPC functions that check the caller's identity server-side
- The local copy is the source of truth; cloud is best-effort sync on top

### Authentication

- Email/password with optional TOTP multi-factor authentication through Supabase Auth, plus single-use recovery codes stored as hashes
- The signed-in session is kept in localStorage only as AES-GCM ciphertext. Its key is a non-extractable WebCrypto key in IndexedDB, so copied browser storage does not reveal the tokens; without key storage the session stays in memory. Encryption does not stop a script already running on the site from using the session, which is what the Content Security Policy guards against
- Account deletion is self-service in Settings (`delete_own_account` RPC) or by email request
- No custom TOTP algorithm; TOTP enrolment and challenges use the Supabase MFA API

### Browser Security

- Content Security Policy in `public/_headers`: scripts only from the site itself, Cloudflare Web Analytics and Turnstile
- The only inline scripts are the boot scripts in `src/app/boot/`; their SHA-256 hashes are written into the CSP at build time, so no other inline script runs
- HSTS with preload, `X-Frame-Options: DENY`, `frame-ancestors 'none'` and a restrictive `Permissions-Policy`
- `target="_blank"` links always include `rel="noopener noreferrer"` (enforced by ESLint)

---

## Reporting a Vulnerability

Do not open a public GitHub issue for security vulnerabilities.

### Option 1: GitHub Security Advisory (preferred)

1. Go to the [Security tab](https://github.com/chessviewer-org/chess-viewer/security).
2. Click "Report a vulnerability".
3. Fill in the advisory form.

### Option 2: Direct Email

Send to: [contact@chessvision.org](mailto:contact@chessvision.org)  
Subject: `[SECURITY] <brief description>`

### What to Include

- Type of vulnerability (XSS, injection, authentication bypass, etc.)
- Steps to reproduce
- Potential impact
- Proof of concept, if available

### Response Timeline

- Initial acknowledgment: within 48 hours
- Fix development: typically 5–10 business days depending on severity
- Public disclosure: after a fix is released (coordinated disclosure)

---

## Dependency Security

Dependencies are monitored via Dependabot. Run `pnpm audit` locally to check for known vulnerabilities.

---

_Last updated: November 2026_
