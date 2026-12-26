#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/public/og-image.png}"
FONT="$ROOT/public/fonts/inter/inter-latin-az-wght-normal.woff2"
BOLD_FONT="$(fc-match -f '%{file}' 'sans-serif:weight=bold')"

magick -size 1200x630 gradient:'#141419'-'#0d0d10' \
  \( -size 650x650 radial-gradient:'rgba(161,119,29,0.19)'-'rgba(161,119,29,0)' \) \
  -geometry -50-10 -composite \
  \( "$ROOT/public/knight.png" -trim +repage -resize x360 \) \
  -geometry +150+135 -composite \
  -font "$BOLD_FONT" -pointsize 95 -fill '#f4f3fb' \
  -draw "text 500,248 'ChessViewer'" \
  -font "$FONT" -pointsize 34 -fill '#c9a12f' \
  -draw "text 500,312 'Chess diagram editor and export'" \
  -pointsize 24 -fill '#b4b3c2' \
  -draw "text 500,362 'Standard, fairy chess and LaTeX diagrams,' text 500,396 'made in your browser.'" \
  -stroke '#34333e' -draw 'line 500,446 1060,446' +stroke \
  -pointsize 22 -fill '#f4f3fb' -draw "text 500,486 'chessvision.org'" \
  -pointsize 20 -fill '#87869a' -draw "text 852,486 'Free and open source'" \
  -depth 8 -strip "$OUT"

magick identify -format '%f: %wx%h, %B bytes\n' "$OUT"
