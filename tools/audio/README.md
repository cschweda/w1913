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

1. A headword has a recording only where it has a "sounds like": the CMU Pronouncing Dictionary has the word and agrees with the 1913's own stress (`apps/site/shared/sounds.ts`). So *record* the noun and *record* the verb get different clips, and a word CMU says two ways with nothing to choose between them gets none. Since v0.22.0 a word CMU does not list gets sounds worked out from its spelling (`src/g2p.ts`, eSpeak NG), kept under the same stress test and labelled a guess on the site; `node src/g2p.ts` rewrites `apps/site/data/g2p-w1913.txt`, `--check` scores the method.
2. `apps/site/shared/audio.ts` turns the CMU phones into the model's phones and names the clip by a hash of them.
3. The speech model is given the phones, never the spelling, so it cannot guess.
4. Each clip is cut where the word starts and ends, repaired where the model slipped (`src/shape.ts`), faded at the edges, levelled, and written to `cache/audio/<voice>/<hash>.mp3` (not in git).
5. The database import stores the same hash for each entry (`entries.clip`), so the site knows the address without a manifest: `https://audio.w1913.com/<voice>/<hash>.mp3`.

Changing the phone mapping or the cutting means raising `AUDIO_VERSION` in `apps/site/shared/audio.ts`, which renames every clip; then run the full set again, publish, and release the site.

## Things learned the hard way

- **A word said alone trips the model in four ways**, all found by ear on 13 December 2026 (audio version 2). The trimming cut quiet first consonants ("ace" for "case"). A bare string of sounds made very short words stumble ("a-key"): the model is now given a full stop after them. An opening f, th, s, sh or ch sometimes began with a moment of voice ("vish" for "fish"). And a voiced sound sometimes followed the last consonant ("thick-ah", "red-a"). `src/shape.ts` finds and repairs the last two by measuring loudness and zero crossings; the run's log counts how many clips each repair changed. The rules were tuned on about a hundred words and judged by ear, so listen to a sample after a full run.
- **Some words a voice simply says wrongly.** `src/overrides.ts` lists them, voice by voice, with what that voice is given instead; each line was judged by ear. There is no way to find these but listening.
- **Emma adds an "s" to words that end in voice.** About one in five of her clips ending in a vowel or in m, n, ng, l or r had a stretch of hiss after the last sound ("Hyrcanians", "bonnyclabbert"); the other two voices almost never do it (3 clips in 8,000). `shape.ts` cuts any such hiss off. Found by ear, then counted by a scan of 11,931 clips.
- **Emma is a British voice given American sounds**, which is why she sounds neither: a character, not a fault.
- **ffmpeg now and then never returns.** About one run in two thousand hangs, at no load, with nothing wrong in the clip: measured on 12 December 2026 with the same 0.8 s of sound encoded 7,500 times, it hung on the external disk, on the internal disk, and with the loudness filter left out. The first full run sat idle for 54 minutes on one. So each encode gets 60 seconds and one more try, and a clip is written under a temporary name and renamed only when whole. The cause was not found.
- **Two runs at once are no faster than one** when the machine is busy with other work; `--reverse` lets a second run start from the end of the list when it is not.
- **`ls | head -1` stops a script** that has `set -o pipefail` once a folder is large: `publish.sh` uses `sed -n 1p`.

## Publishing

The clips are served as plain files from `audio.w1913.com`, a static site on the same server as w1913.com (`/home/forge/audio.w1913.com/public/`). `publish.sh` copies only what is new by rsync over SSH as `forge`, deletes nothing, and checks that each voice can be fetched. The server sends `Access-Control-Allow-Origin: https://w1913.com` and a one-year immutable cache; that is set in the site's nginx file through Forge.

Publish the clips **before** releasing a site version that expects them. If a clip is missing or cannot be fetched, Say it falls back to the device's voice.

## The model and the voices

[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0, run through `kokoro-js`. The voices are Heart (the default) and Bella, American, and Emma, British, chosen by ear on 12 December 2026 and shown on the site as Voice 1 to 3. Emma is given the same American sounds, so she has a British timbre and not British pronunciation. The pronunciations are modern American because CMU's are: neither Gutenberg text of the 1913 kept its vowel marks. `--audition bf_emma` tries a voice that is not in the list.

The cutting rules came from the Latin tutor Tirunculus, which uses the same model.
