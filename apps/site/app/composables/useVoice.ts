// Recorded pronunciations: which voice plays, kept in this browser, and one
// shared player so a new clip stops the last one.
//
// With the offline copy on (useOffline.ts), each clip that is played is also
// kept on the device, with a note of which word it belongs to, so a word that
// has been heard can be heard again with no connection (OfflineEntry.vue).
// All the clips together are far too large to save unasked.
import { DEFAULT_VOICE, VOICES, clipUrl, isVoiceId } from "../../shared/audio";

const KEY = "w1913:voice";
/** slug -> clip, for the words heard while the offline copy was on. */
const HEARD = "w1913:heard";
const HEARD_MAX = 5000;
/** Named like the other offline caches, so removing the copy removes it (and public/sw.js keeps it). */
const AUDIO_CACHE = "w1913-audio-v1";
const OFFLINE_FLAG = "w1913-offline";
let player: HTMLAudioElement | null = null;
let blobUrl: string | null = null;

const readHeard = (): Record<string, string> => {
  try { return JSON.parse(localStorage.getItem(HEARD) ?? "{}") as Record<string, string>; } catch { return {}; }
};
/** The clip of a word heard earlier with the offline copy on, if any. */
export function heardClip(slug: string): string | null {
  const c = readHeard()[slug];
  return typeof c === "string" && /^[0-9a-f]{16}$/.test(c) ? c : null;
}
const keeping = () => { try { return "caches" in window && !!localStorage.getItem(OFFLINE_FLAG); } catch { return false; } };

/** Keeps a clip that has just played, and notes its word. Failure is silent: it is a convenience. */
async function keep(url: string, clip: string, slug?: string) {
  try {
    const cache = await caches.open(AUDIO_CACHE);
    if (!(await cache.match(url))) {
      const res = await fetch(url, { mode: "cors", credentials: "omit" });
      if (res.ok) await cache.put(url, res);
    }
    if (slug) {
      const heard = readHeard();
      delete heard[slug];
      heard[slug] = clip;
      const keys = Object.keys(heard);
      for (const k of keys.slice(0, Math.max(0, keys.length - HEARD_MAX))) delete heard[k];
      localStorage.setItem(HEARD, JSON.stringify(heard));
    }
  } catch { /* not kept */ }
}
/** A kept copy of the clip, in the chosen voice or else any voice. */
async function kept(clip: string, voiceId: string): Promise<Blob | null> {
  try {
    if (!("caches" in window) || !(await caches.has(AUDIO_CACHE))) return null;
    const cache = await caches.open(AUDIO_CACHE);
    for (const v of [voiceId, ...VOICES.map((x) => x.id).filter((id) => id !== voiceId)]) {
      const hit = await cache.match(clipUrl(clip, v));
      if (hit) return await hit.blob();
    }
  } catch { /* none */ }
  return null;
}

export function useVoice() {
  const voice = useState<string>("voice", () => DEFAULT_VOICE);
  /** The clip now playing, if any: buttons show "Stop" for it. */
  const playing = useState<string | null>("voice-playing", () => null);

  onMounted(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (isVoiceId(saved)) voice.value = saved;
    } catch { /* private mode: the default voice */ }
  });
  function choose(id: string) {
    if (!isVoiceId(id)) return;
    voice.value = id;
    try { localStorage.setItem(KEY, id); } catch { /* not kept */ }
  }
  function stop() {
    player?.pause();
    player = null;
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    playing.value = null;
  }
  /**
   * Plays a clip in the chosen voice: from the network, or with no network
   * from the copy kept on the device. Resolves false if it cannot be played,
   * so the caller can fall back. `slug` is the word it belongs to; `guessed`
   * says the sounds were worked out from the spelling (for the count of plays).
   * `count` is off for the Preferences page's samples, which look up no word.
   */
  async function play(clip: string, slug?: string, source = 0, count = true): Promise<boolean> {
    const counted = (ok: boolean) => { if (ok && count) track("Say it", { voice: voice.value, source: source === 1 ? "guess" : source === 2 ? "1913" : "cmu" }); return ok; };
    stop();
    playing.value = clip;
    const url = clipUrl(clip, voice.value);
    const start = (src: string) => {
      const audio = new Audio(src);
      player = audio;
      const done = () => { if (player === audio) stop(); };
      audio.addEventListener("ended", done);
      return audio.play().then(() => true, () => { done(); return false; });
    };
    if (navigator.onLine !== false && (await start(url))) {
      if (keeping()) void keep(url, clip, slug);
      return counted(true);
    }
    const blob = await kept(clip, voice.value);
    if (!blob) { playing.value = null; return false; }
    playing.value = clip;
    blobUrl = URL.createObjectURL(blob);
    return counted(await start(blobUrl));
  }
  return { voice, voices: VOICES, playing, choose, play, stop };
}
