#!/usr/bin/env bash
# =====================================================================
# scripts/a11y.sh: the accessibility check DESIGN.md §5 asks for, over one
# page of every kind, at desktop and phone widths, in both themes' default.
#
#   pnpm a11y                      # against http://localhost:3913
#   pnpm a11y https://w1913.com    # against the live site
#
# Needs the axecap command (axe-core in a headless browser), which is a
# local tool and not a dependency of this repository; without it the script
# says so and stops. Exit status 1 when any page has a WCAG 2.2 AA violation.
# Add a path below when a new kind of page ships.
# =====================================================================
set -uo pipefail

BASE="${1:-http://localhost:3913}"
AXECAP="${AXECAP:-$(command -v axecap || echo "$HOME/.local/bin/axecap")}"
if [ ! -x "$AXECAP" ]; then
  echo "axecap is not installed (looked for it on PATH and at ~/.local/bin/axecap)."
  echo "Set AXECAP=/path/to/axecap, or run axe-core against the pages listed in this script by hand."
  exit 2
fi

PAGES=(
  "/" "/sublime" "/night" "/w/check" "/zzzznotaword"
  "/search" "/search?q=walk+idly" "/search?pattern=s%3Fbl*" "/search?like=lofty&syl=2&stress=1"
  "/search?rhyme=night" "/search?q=sleep&in=quotes"
  "/label" "/label/obs" "/origins" "/origins/icelandic" "/author" "/author/shakespeare"
  "/synonyms" "/synonyms/compare?w=abandon,desert,forsake"
  "/check" "/cards" "/saved" "/about" "/about/privacy" "/about/preferences" "/open/saunter"
)

failed=0
for p in "${PAGES[@]}"; do
  for view in desktop mobile; do
    if [ "$view" = mobile ]; then out="$("$AXECAP" --quiet audit "$BASE$p" --level aa --allow-http-error --viewport mobile 2>&1)"; else out="$("$AXECAP" --quiet audit "$BASE$p" --level aa --allow-http-error 2>&1)"; fi
    status=$?
    if [ $status -ne 0 ] || ! printf '%s' "$out" | grep -qiE '(^|[^0-9])0 violations|no violations'; then
      failed=$((failed + 1))
      printf 'FAIL %-8s %s\n%s\n\n' "$view" "$p" "$out"
    else
      printf 'ok   %-8s %s\n' "$view" "$p"
    fi
  done
done
[ "$failed" -eq 0 ] && echo "No WCAG 2.2 AA violations on ${#PAGES[@]} pages at two widths." || echo "$failed page checks failed."
[ "$failed" -eq 0 ]
