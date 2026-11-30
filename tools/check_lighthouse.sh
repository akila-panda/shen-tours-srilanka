#!/bin/bash
# Lighthouse (mobile preset) on / and /pl/ against the built site.
# Usage: bun run build && bash tools/check_lighthouse.sh   (needs Node and a Chromium: CHROME_PATH=/path/to/chrome)
# Run it on a machine with internet and a gzip-capable server (bun run preview) for numbers that mean anything.
set -e
cd "$(dirname "$0")/.."
bun run preview --port 5190 >/dev/null 2>&1 &
PID=$!; trap 'kill $PID' EXIT; sleep 2
for p in "" pl/; do
  npx --yes lighthouse "http://localhost:5190/$p" --chrome-flags="--headless --no-sandbox" \
    --only-categories=performance,accessibility,seo,best-practices --output=json --output-path="/tmp/lh-${p:-en}.json" --quiet
  node -e "const d=require('/tmp/lh-${p:-en}.json');console.log('${p:-en}',Object.fromEntries(Object.entries(d.categories).map(([k,v])=>[k,Math.round(v.score*100)])),'LCP',d.audits['largest-contentful-paint'].displayValue,'TBT',d.audits['total-blocking-time'].displayValue,'CLS',d.audits['cumulative-layout-shift'].displayValue)"
done
