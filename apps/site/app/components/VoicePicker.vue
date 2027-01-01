<script setup lang="ts">
// The choice of recorded voice (shared/audio.ts), kept in this browser. Only
// on the Preferences page: beside a word there is one button, Say it (v0.23.0).
// Choosing a voice says a sample word in it.
import { clipName } from "../../shared/audio";

/** "dictionary", as CMU gives it. */
const SAMPLE = clipName(["D", "IH1", "K", "SH", "AH0", "N", "EH2", "R", "IY0"]);
const ACCENT: Record<string, string> = { heart: "American", bella: "American", emma: "British" };
const { voice, voices, choose, play } = useVoice();
const failed = ref(false);
async function pick(id: string) {
  choose(id);
  failed.value = !(await play(SAMPLE, undefined, 0, false));
}
</script>

<template>
  <div>
    <div class="vp" role="group" aria-label="Recorded voice">
      <button v-for="v in voices" :key="v.id" type="button" :class="['btn', 'v', { on: voice === v.id }]" :aria-pressed="voice === v.id" @click="pick(v.id)">
        <b>{{ v.name }}</b> <span>{{ ACCENT[v.id] }}</span>
      </button>
    </div>
    <p role="status" class="no">{{ failed ? "Your choice is kept, but the sample could not be played." : "" }}</p>
  </div>
</template>

<style scoped>
.vp { display: flex; flex-wrap: wrap; gap: 12px; }
.v { display: inline-flex; align-items: center; gap: 8px; font-size: 16px; }
.v.on { background: var(--fg); color: var(--bg); border-color: var(--fg); }
.no { margin: 8px 0 0; font-size: 15px; }
</style>
