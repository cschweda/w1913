# tools/audio

Makes the recorded pronunciations that **Say it** plays: one clip for each distinct pronunciation of a headword, in each voice.

```bash
pnpm audio -- --all                 # every clip, in every voice (about 1.5 hours a voice; clips already made are kept)
pnpm audio -- --words sublime,record
pnpm audio -- --sample 60           # a spread of sixty, with a page to listen to them
pnpm audio:publish                  # copy the clips to audio.w1913.com
```

First, once: `cd tools/audio && pnpm install`. It needs `ffmpeg` on the path. The first run downloads the speech model (about 330 MB) into a local cache. It costs nothing to run: the model is open source and runs on your own machine. This folder is installed on its own, outside the main workspace, so neither CI nor a deploy touches it.

## How it works

1. A headword has a recording only where it has a "sounds like": the CMU Pronouncing Dictionary has the word and agrees with the 1913's own stress (`apps/site/shared/sounds.ts`). So *record* the noun and *record* the verb get different clips, and a word CMU says two ways with nothing to choose between them gets none.
2. `apps/site/shared/audio.ts` turns the CMU phones into the model's phones and names the clip by a hash of them.
3. The speech model is given the phones, never the spelling, so it cannot guess.
4. Each clip is cut where the word starts and ends, faded at the edges, levelled, and written to `cache/audio/<voice>/<hash>.mp3` (not in git).
5. The database import stores the same hash for each entry (`entries.clip`), so the site knows the address without a manifest: `https://audio.w1913.com/<voice>/<hash>.mp3`.

Changing the phone mapping or the cutting means raising `AUDIO_VERSION` in `apps/site/shared/audio.ts`, which renames every clip; then run the full set again, publish, and release the site.

## Publishing

The clips are served as plain files from `audio.w1913.com`, a static site on the same server as w1913.com (`/home/forge/audio.w1913.com/public/`). `publish.sh` copies only what is new by rsync over SSH as `forge`, deletes nothing, and checks that each voice can be fetched. The server sends `Access-Control-Allow-Origin: https://w1913.com` and a one-year immutable cache; that is set in the site's nginx file through Forge.

Publish the clips **before** releasing a site version that expects them. If a clip is missing or cannot be fetched, Say it falls back to the device's voice.

## The model and the voices

[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0, run through `kokoro-js`. The voices are Heart (the default) and Bella, American, and Emma, British, chosen by ear on 12 December 2026 and shown on the site as Voice 1 to 3. Emma is given the same American sounds, so she has a British timbre and not British pronunciation. The pronunciations are modern American because CMU's are: neither Gutenberg text of the 1913 kept its vowel marks. `--audition bf_emma` tries a voice that is not in the list.

The cutting rules came from the Latin tutor Tirunculus, which uses the same model.
