#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

if [[ -d "$ROOT/Client" ]]; then
  echo "Building client..."
  cd "$ROOT/Client"
  npm install
  npm run build
fi

export NODE_ENV="production"
export SERVE_CLIENT="true"

cd "$ROOT/Server"
if [[ ! -d node_modules ]]; then
  echo "Installing server dependencies..."
  npm install --include=dev
fi

exec node server.js
