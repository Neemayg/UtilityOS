#!/usr/bin/env bash
# Checks the live site's security headers and key pages.
set -u
URL="${1:-https://utilityos-alpha.vercel.app}"
echo "== headers $URL/"; curl -sI "$URL/" | grep -iE "^(HTTP|content-security-policy|x-robots-tag|referrer-policy|x-content-type-options)"
for p in / /merge-pdf/ /history/ /settings/ /privacy/ /open/ /sw.js /manifest.webmanifest /icon-512.png; do
  printf "%-24s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code}' "$URL$p")"
done
curl -s "$URL/" | grep -o '<meta name="robots" content="[^"]*"' | head -1
