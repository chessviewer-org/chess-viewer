#!/usr/bin/env bash

set -euo pipefail

BASE="${1:?Usage: smoke-test.sh <base-url>}"
failures=0

expect_status() {
  local expected="$1" method="$2" path="$3" actual
  actual="$(curl --silent --max-time 10 --output /dev/null --write-out '%{http_code}' --request "$method" "$BASE$path" || true)"
  if [[ "$actual" == "$expected" ]]; then
    printf '  ok    %s %s -> %s\n' "$method" "$path" "$actual"
  else
    printf '  FAIL  %s %s -> %s, expected %s\n' "$method" "$path" "$actual" "$expected" >&2
    failures=$((failures + 1))
  fi
}

expect_header() {
  local path="$1" name="$2" pattern="$3" value
  value="$({ curl --silent --max-time 10 --output /dev/null --dump-header - --header 'Accept-Encoding: gzip' "$BASE$path" || true; } \
    | tr -d '\r' | awk -v name="$name" 'tolower($0) ~ "^" tolower(name) ":" { sub(/^[^:]+: */, ""); print }')"
  if [[ "$value" =~ $pattern ]]; then
    printf '  ok    %s header %s\n' "$path" "$name"
  else
    printf '  FAIL  %s header %s is "%s", expected /%s/\n' "$path" "$name" "$value" "$pattern" >&2
    failures=$((failures + 1))
  fi
}

printf 'Smoke testing %s\n' "$BASE"
expect_status 200 GET /healthz
expect_status 200 GET /
expect_status 200 GET /fen-history
expect_status 200 GET /embed
expect_status 200 GET /licenses/README.md
expect_status 200 GET /piece/ATTRIBUTION.md
expect_status 404 GET /missing-page
expect_status 404 GET /.hidden-probe
expect_status 405 POST /
expect_status 405 PUT /index.html
expect_status 405 DELETE /index.html
expect_header / Content-Security-Policy "^default-src 'self';"
expect_header / X-Frame-Options '^DENY$'
expect_header / Content-Security-Policy "frame-ancestors 'none'"
expect_header / X-Robots-Tag '^$'
expect_header /settings X-Frame-Options '^DENY$'
expect_header /settings Content-Security-Policy "frame-ancestors 'none'"
expect_header /embed X-Frame-Options '^$'
expect_header /embed Content-Security-Policy "^default-src 'none';.* frame-ancestors \*$"
expect_header /embed X-Robots-Tag '^noindex$'
expect_header /embed X-Content-Type-Options '^nosniff$'
expect_header / X-Content-Type-Options '^nosniff$'
expect_header / Cross-Origin-Opener-Policy '^same-origin$'
expect_header / Content-Encoding '^gzip$'
expect_header / Server '^nginx$'

if ((failures > 0)); then
  printf '%d smoke check(s) failed\n' "$failures" >&2
  exit 1
fi
printf 'All smoke checks passed\n'
