#!/usr/bin/env bash
set -euo pipefail

echo "→ Running Vitest test suite..."
npm test

echo "→ Building production bundle..."
npm run build

if [[ "${1:-}" == "--no-preview" ]]; then
  echo "✓ Tests and build completed (--no-preview specified)."
  exit 0
fi

echo "→ Starting Vite preview server..."
npm run preview -- --host 0.0.0.0 --port "${PORT:-4173}"
