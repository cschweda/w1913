<script setup lang="ts">
// The recorded voices (shared/audio.ts): the choice is kept in this browser.
// Where the picker belongs to one word (`clip`), choosing a voice also says the
// word in it (v0.22.0): pressing a voice is asking to hear it. Where it stands
// for a whole page of words (several recordings, the Read page) it only chooses.
const props = defineProps<{ clip?: string | null; slug?: string; guessed?: boolean }>();
const { voice, voices, choose, play } = useVoice();
function pick(id: string) {
  choose(id);
  if (props.clip) void play(props.clip, props.slug, props.guessed);
}
</script>

<template>
  <span class="vp" role="group" aria-label="Recorded voice">
    <span class="cap">voice</span>
    <button v-for="v in voices" :key="v.id" type="button" :class="['v', { on: voice === v.id }]" :aria-pressed="voice === v.id" @click="pick(v.id)">{{ v.name }}</button>
  </span>
</template>

<style scoped>
.vp { display: inline-flex; align-items: center; gap: 4px; }
.vp .cap { margin-right: 6px; }
.v { min-height: 32px; padding: 0 10px; font: inherit; font-size: 14px; color: var(--mu); background: none; border: 1px solid transparent; cursor: pointer; }
.v:hover { color: var(--fg); }
.v.on { color: var(--fg); font-weight: 700; border-color: var(--fg); }
</style>
