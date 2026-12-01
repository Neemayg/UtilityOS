#!/usr/bin/env bash
# Deploys web/ to the Vercel project "utilityos" (production). Vercel builds it with `npm run build`.
set -euo pipefail
cd "$(dirname "$0")/../web"
SCOPE="neemay-guptas-projects"
npx --yes vercel@latest whoami >/dev/null 2>&1 || { echo "Not logged in to Vercel. Run: npx vercel login"; exit 3; }
[ -f .vercel/project.json ] || npx --yes vercel@latest link --yes --project utilityos --scope "$SCOPE"
npx --yes vercel@latest deploy --prod --yes --scope "$SCOPE"
