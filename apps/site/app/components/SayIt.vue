<script setup lang="ts">
// "Say it". Where the word has a recorded pronunciation (clip; shared/audio.ts)
// that is played: made from the word's sounds, so it is exact, in modern
// American. Otherwise, or if the recording cannot be fetched (offline), the
// visitor's own device reads the spelling (Web Speech API), which is a guess,
// and the caption says so. Hidden where there is neither.
// `bare`: the button alone, where the page shows the choice of voice once for all its words (the Read page).
// `source`: where the recording's sounds come from (0 CMU, 1 a guess from the spelling, 2 the 1913 school dictionary); counted with the play.
const props = defineProps<{ word: string; clip?: string | null; slug?: string; bare?: boolean; source?: number }>();
const { playing, play, stop } = useVoice();
/** The device's voice is in use for this word: no recording, or it could not be played. */
const guessing = ref(!props.clip);

const supported = ref(false);
const speaking = ref(false);
let voice: SpeechSynthesisVoice | null = null;

/** Rule: prefer a local English voice (en-US, then en-GB, then any en-*); otherwise the default voice. */
function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  const en = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  voice =
    en.find((v) => /en[-_]US/i.test(v.lang) && v.localService) ??
    en.find((v) => /en[-_]GB/i.test(v.lang) && v.localService) ??
    en.find((v) => v.localService) ??
    en[0] ??
    null;
}

onMounted(() => {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
  supported.value = true;
  pickVoice();
  window.speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
});
onBeforeUnmount(() => {
  if (supported.value) {
    window.speechSynthesis.removeEventListener?.("voiceschanged", pickVoice);
    window.speechSynthesis.cancel();
  }
});

const active = computed(() => speaking.value || (!!props.clip && playing.value === props.clip));
async function say() {
  if (props.clip && playing.value === props.clip) return stop();
  if (props.clip && !speaking.value) {
    if (await play(props.clip, props.slug, props.source)) { guessing.value = false; return; }
    guessing.value = true;
    if (!supported.value) return;
  }
  const synth = window.speechSynthesis;
  if (speaking.value) { synth.cancel(); speaking.value = false; return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(props.word);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "en-US";
  u.rate = 0.85;
  u.onend = u.onerror = () => { speaking.value = false; };
  speaking.value = true;
  synth.speak(u);
  track("Say it", { voice: "device", source: "device" });
}
</script>

<template>
  <div v-if="supported || clip" class="say">
    <button type="button" :class="['btn', 'sayb', { on: active }]" @click="say">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        <path v-if="!active" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        <path v-else d="M16 9h2v6h-2zM20 9h2v6h-2z" fill="currentColor" />
      </svg>
      <span>{{ active ? "Stop" : "Say it" }}</span><span v-if="bare" class="vh">: {{ word }}</span>
    </button>
    <VoicePicker v-if="clip && !guessing && !bare" :clip="clip" :slug="slug" :source="source" />
    <template v-else-if="clip && !guessing" />
    <span v-else class="cap">your device's voice, a guess</span>
  </div>
</template>

<style scoped>
.say { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 0 0 16px; }
.sayb { display: inline-flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; }
.sayb.on { border-color: var(--ac); color: var(--ac); }
/* On a phone the caption is kept for screen readers only, so the tools fit one row. */
@media (max-width: 560px) { .say .cap { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } }
</style>
