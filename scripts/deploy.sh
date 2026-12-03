#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# AZEXBUY Build + Git Push + Portainer Stack Redeploy Script
# Portainer Stack: azexbuy (Endpoint ID: 3, Stack ID: 156)
# URL: https://newportainer.octotech.az/#!/3/docker/stacks/azexbuy?id=156&type=2
#
# Setup (create .env.deploy in project root — gitignored):
#   Option A (Recommended - Portainer Stack Webhook):
#     PORTAINER_WEBHOOK_URL="https://newportainer.octotech.az/api/stacks/webhooks/YOUR_WEBHOOK_ID"
#
#   Option B (Portainer API Key):
#     PORTAINER_API_KEY="ptr_xxxxxxxxxxxxxxxx"
#
#   Option C (Portainer Username & Password):
#     PORTAINER_USER="admin"
#     PORTAINER_PASS="your-password"
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PORTAINER_URL="${PORTAINER_URL:-https://newportainer.octotech.az}"
PORTAINER_ENDPOINT_ID="${PORTAINER_ENDPOINT_ID:-3}"
PORTAINER_STACK_ID="${PORTAINER_STACK_ID:-156}"
COMMIT_MSG="${1:-Deploy $(date '+%Y-%m-%d %H:%M:%S')}"

if [[ -f "$ROOT_DIR/.env.deploy" ]]; then
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env.deploy"
fi

echo "==> [1/3] Typecheck & Production Build (Frontend + Admin)..."
npx tsc --noEmit
npm run build
(cd "$ROOT_DIR/admin" && npm run build)

echo "==> [2/3] Git Commit & Push to main..."
git add -A
if ! git diff --cached --quiet; then
  git commit -m "$COMMIT_MSG"
else
  echo "    No new file changes to commit."
fi
git push origin main

echo "==> [3/3] Triggering Portainer Redeploy (Stack #$PORTAINER_STACK_ID, Endpoint #$PORTAINER_ENDPOINT_ID)..."

if [[ -n "${PORTAINER_WEBHOOK_URL:-}" ]]; then
  HTTP_CODE=$(curl -sS -o /tmp/portainer_deploy_resp.txt -w "%{http_code}" -X POST "$PORTAINER_WEBHOOK_URL")
  if [[ "$HTTP_CODE" -ge 200 && "$HTTP_CODE" -lt 300 ]]; then
    echo "    OK! Portainer webhook triggered (HTTP $HTTP_CODE)."
  else
    echo "    ERROR! Portainer webhook failed (HTTP $HTTP_CODE):"
    cat /tmp/portainer_deploy_resp.txt
    exit 1
  fi
elif [[ -n "${PORTAINER_API_KEY:-}" ]]; then
  HTTP_CODE=$(curl -sS -o /tmp/portainer_deploy_resp.txt -w "%{http_code}" \
    -X PUT "${PORTAINER_URL}/api/stacks/${PORTAINER_STACK_ID}/git/redeploy?endpointId=${PORTAINER_ENDPOINT_ID}" \
    -H "X-API-Key: ${PORTAINER_API_KEY}" \
    -H "Content-Type: application/json" \
    -d '{"pullImage":true,"prune":false}')
  if [[ "$HTTP_CODE" -ge 200 && "$HTTP_CODE" -lt 300 ]]; then
    echo "    OK! Portainer stack redeploy started (HTTP $HTTP_CODE)."
  else
    echo "    ERROR! Portainer API redeploy failed (HTTP $HTTP_CODE):"
    cat /tmp/portainer_deploy_resp.txt
    exit 1
  fi
elif [[ -n "${PORTAINER_USER:-}" && -n "${PORTAINER_PASS:-}" ]]; then
  JWT=$(curl -sS -X POST "${PORTAINER_URL}/api/auth" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"${PORTAINER_USER}\",\"password\":\"${PORTAINER_PASS}\"}" \
    | node -e 'const d = JSON.parse(require("fs").readFileSync(0,"utf8")); process.stdout.write(d.jwt || "");')
  if [[ -z "$JWT" ]]; then
    echo "    ERROR! Portainer login failed. Check PORTAINER_USER / PORTAINER_PASS in .env.deploy."
    exit 1
  fi
  HTTP_CODE=$(curl -sS -o /tmp/portainer_deploy_resp.txt -w "%{http_code}" \
    -X PUT "${PORTAINER_URL}/api/stacks/${PORTAINER_STACK_ID}/git/redeploy?endpointId=${PORTAINER_ENDPOINT_ID}" \
    -H "Authorization: Bearer ${JWT}" \
    -H "Content-Type: application/json" \
    -d '{"pullImage":true,"prune":false}')
  if [[ "$HTTP_CODE" -ge 200 && "$HTTP_CODE" -lt 300 ]]; then
    echo "    OK! Portainer stack redeploy started (HTTP $HTTP_CODE)."
  else
    echo "    ERROR! Portainer API redeploy failed (HTTP $HTTP_CODE):"
    cat /tmp/portainer_deploy_resp.txt
    exit 1
  fi
else
  echo "    SKIPPED Portainer trigger: .env.deploy not configured."
  echo "    Create .env.deploy with PORTAINER_WEBHOOK_URL, PORTAINER_API_KEY, or PORTAINER_USER+PORTAINER_PASS."
  exit 0
fi

echo "==> Done! https://azexbuy.com/ will be updated shortly."

if command -v osascript >/dev/null 2>&1; then
  osascript -e 'display notification "Build, Git Push ve Portainer Stack #156 deploy tamamlandı!" with title "AZEXBUY Deploy" subtitle "https://azexbuy.com/" sound name "Glass"'
fi
