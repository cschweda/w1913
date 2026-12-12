#!/usr/bin/env bash
# Copy the recorded pronunciations to the server that serves them. Only new
# files travel. Nothing is deleted on the server: an older page that someone
# still has open may ask for an older clip.
#
#   AUDIO_REMOTE   where to copy to     default forge@audio.w1913.com:/home/forge/audio.w1913.com/public/
#   AUDIO_URL      where they are read  default https://audio.w1913.com
set -euo pipefail

cd "$(dirname "$0")/../.."
SOURCE="cache/audio/"
REMOTE="${AUDIO_REMOTE:-forge@audio.w1913.com:/home/forge/audio.w1913.com/public/}"
URL="${AUDIO_URL:-https://audio.w1913.com}"

[ -d "$SOURCE" ] || { echo "No recordings in $SOURCE. Run: pnpm audio -- --all" >&2; exit 1; }

echo "Copying $(find "$SOURCE" -name '*.mp3' | wc -l | tr -d ' ') recordings to $REMOTE"
# ssh checks the server's host key as usual: an unknown or changed key stops the copy.
# Only .mp3 files inside voice folders travel (not the listening page).
rsync -az --stats --include='*/' --include='*.mp3' --exclude='*' "$SOURCE" "$REMOTE" |
  { grep -E 'files transferred|total size' || true; }

# Check that one recording from each voice can be fetched as a browser on w1913.com would.
failed=0
for voice in "$SOURCE"*/; do
  name="$(basename "$voice")"
  # sed reads the whole listing: `head -1` would close the pipe early and, with pipefail, stop the script.
  clip="$(ls "$voice" | sed -n 1p)"
  status="$(curl -s -o /dev/null -w '%{http_code}' "$URL/$name/$clip")"
  if [ "$status" != "200" ]; then
    echo "  $name: $URL/$name/$clip answered $status" >&2
    failed=1
  fi
done
[ "$failed" = 0 ] && echo "Every voice answers at $URL" || exit 1
