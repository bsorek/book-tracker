#!/bin/sh
# Offline verifier. eh runs it in a sandbox with no network, so every step must work offline:
# no package downloads, no Google fonts, no Neon (tests use PGlite in memory).
set -eu
cd "$(dirname "$0")/.."

export NEXT_TELEMETRY_DISABLED=1
export CI=1

if [ ! -d node_modules ]; then
  echo "verify: node_modules is missing. Run: npm ci --ignore-scripts" >&2
  exit 1
fi

echo "== lint"
npm run --silent lint
echo "== typecheck"
npm run --silent typecheck
echo "== unit tests"
npm run --silent test
echo "== migrations match the schema"
npx drizzle-kit check
echo "== build"
npm run --silent build
# End-to-end tests need a local port for the app server. eh's offline sandbox blocks all
# networking, including loopback, so they run in CI and on the owner's machine instead.
if node -e 'require("node:net").createServer().on("error", () => process.exit(3)).listen(0, "127.0.0.1", function () { this.close(); })' 2>/dev/null; then
  echo "== end-to-end tests"
  npm run --silent test:e2e
  echo "verify: OK"
else
  echo "== end-to-end tests: SKIPPED (no local port in this sandbox; CI runs them)"
  echo "verify: OK without end-to-end tests"
fi
