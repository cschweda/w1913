<script setup lang="ts">
// The two recorded voices (shared/audio.ts): the choice is kept in this browser.
const { voice, voices, choose } = useVoice();
</script>

<template>
  <span class="vp" role="group" aria-label="Recorded voice">
    <span class="cap">voice</span>
    <button v-for="v in voices" :key="v.id" type="button" :class="['v', { on: voice === v.id }]" :aria-pressed="voice === v.id" @click="choose(v.id)">{{ v.name }}</button>
  </span>
</template>

<style scoped>
.vp { display: inline-flex; align-items: center; gap: 4px; }
.vp .cap { margin-right: 6px; }
.v { min-height: 32px; padding: 0 10px; font: inherit; font-size: 14px; color: var(--mu); background: none; border: 1px solid transparent; cursor: pointer; }
.v:hover { color: var(--fg); }
.v.on { color: var(--fg); font-weight: 700; border-color: var(--fg); }
</style>
