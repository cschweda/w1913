// Recorded pronunciations: which of the two voices plays, kept in this
// browser, and one shared player so a new clip stops the last one.
import { DEFAULT_VOICE, VOICES, clipUrl, isVoiceId } from "../../shared/audio";

const KEY = "w1913:voice";
let player: HTMLAudioElement | null = null;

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
    playing.value = null;
  }
  /** Plays a clip in the chosen voice. Resolves false if it cannot be fetched or played (offline, say), so the caller can fall back. */
  function play(clip: string): Promise<boolean> {
    stop();
    const audio = new Audio(clipUrl(clip, voice.value));
    player = audio;
    playing.value = clip;
    const done = () => { if (player === audio) { player = null; playing.value = null; } };
    audio.addEventListener("ended", done);
    return audio.play().then(() => true, () => { done(); return false; });
  }
  return { voice, voices: VOICES, playing, choose, play, stop };
}
