#!/usr/bin/env bash
# Create the first admin user against a running Vistara API.
set -euo pipefail

BASE_URL="${1:-http://localhost:5000}"
NAME="${ADMIN_NAME:-Admin}"
EMAIL="${ADMIN_EMAIL:-admin@vistara.com}"
PASSWORD="${ADMIN_PASSWORD:-Admin@12345}"

echo "Creating admin at $BASE_URL ..."
RESP="$(curl -sS -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$NAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"role\":\"admin\"}")"

echo "$RESP" | node -e "
const fs=require('fs');
const raw=fs.readFileSync(0,'utf8');
let j={};
try { j=JSON.parse(raw); } catch { console.log(raw); process.exit(1); }
if (j.success) {
  console.log('OK:', j.message);
  console.log('Login email:', '$EMAIL');
  console.log('Login password:', '$PASSWORD');
  process.exit(0);
}
console.error('FAILED:', j.message || raw);
process.exit(1);
"
