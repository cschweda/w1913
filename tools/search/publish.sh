#!/usr/bin/env bash
# Copy the search-by-meaning pack (src/pack.ts) to the server, into the
# cache folder every release shares. The site reads the pack for its own
# edition; a pack for another edition is ignored. Do this BEFORE releasing a
# version that pins a new edition, or search by meaning is off until it is done.
#
#   SEARCH_REMOTE   where to copy to   default forge@w1913.com:/home/forge/w1913.com/cache/search/pack/
set -euo pipefail

cd "$(dirname "$0")/../.."
SOURCE="cache/search/pack/"
REMOTE="${SEARCH_REMOTE:-forge@w1913.com:/home/forge/w1913.com/cache/search/pack/}"
[ -d "$SOURCE" ] || { echo "No pack in $SOURCE. Run: cd tools/search && pnpm embed --model bge && pnpm pack-site" >&2; exit 1; }
# ssh checks the server's host key as usual: an unknown or changed key stops the copy.
ssh "${REMOTE%%:*}" "mkdir -p '${REMOTE#*:}'"
rsync -az --stats "$SOURCE" "$REMOTE" | { grep -E 'files transferred|total size' || true; }
echo "Copied. A running site picks a new pack up at its next restart or release."
