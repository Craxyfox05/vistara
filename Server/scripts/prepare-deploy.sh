#!/usr/bin/env bash
# Prepare production secrets + env file for Docker / VPS deploy.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEPLOY_DIR="$ROOT/Server/deploy"
ENV_FILE="$DEPLOY_DIR/.env"
EXAMPLE="$DEPLOY_DIR/env.production.example"

mkdir -p "$DEPLOY_DIR"

if [[ ! -f "$EXAMPLE" ]]; then
  echo "Missing $EXAMPLE"
  exit 1
fi

if [[ -f "$ENV_FILE" ]]; then
  echo "Found existing $ENV_FILE (leaving it unchanged)."
else
  cp "$EXAMPLE" "$ENV_FILE"
  ACCESS="$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")"
  REFRESH="$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")"
  DBPASS="$(node -e "console.log(require('crypto').randomBytes(18).toString('base64url'))")"
  ROOTPASS="$(node -e "console.log(require('crypto').randomBytes(18).toString('base64url'))")"

  # portable in-place replace
  python3 - <<PY
from pathlib import Path
p = Path("$ENV_FILE")
text = p.read_text()
text = text.replace("REPLACE_WITH_64_PLUS_HEX", "$ACCESS", 1)
text = text.replace("REPLACE_WITH_DIFFERENT_64_PLUS_HEX", "$REFRESH", 1)
text = text.replace("CHANGE_ME_strong_db_password", "$DBPASS", 1)
text = text.replace("CHANGE_ME_strong_root_password", "$ROOTPASS", 1)
p.write_text(text)
print("Wrote $ENV_FILE with generated secrets.")
PY
fi

echo ""
echo "Next steps:"
echo "  1. Edit Server/deploy/.env → set ALLOWED_ORIGINS to your real domain (https://...)"
echo "  2. Install Docker Desktop (if needed), then from project root:"
echo "       npm run docker:up"
echo "  3. Create admin:"
echo "       npm run create:admin -- http://localhost:5000"
echo "  4. Open the site URL and log in."
echo ""
echo "Without Docker (VPS + local/XAMPP MySQL):"
echo "  npm run build:client && npm run start:prod --prefix Server"
