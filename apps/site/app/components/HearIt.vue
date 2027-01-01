<script setup lang="ts">
// A second recorded pronunciation (shared/audio.ts): shown beside "sounds like"
// where an entry is said differently from the page's Say it, as "record" the
// verb is from the noun.
const props = defineProps<{ clip: string; word: string; slug?: string; source?: number }>();
const { playing, play, stop } = useVoice();
const on = computed(() => playing.value === props.clip);
const failed = ref(false);
async function toggle() {
  if (on.value) return stop();
  failed.value = !(await play(props.clip, props.slug, props.source));
}
</script>

<template>
  <button type="button" :class="['hear', { on }]" @click="toggle">
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path v-if="!on" d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
    <span>{{ on ? "Stop" : "Hear it" }}</span><span class="vh">: {{ word }}</span>
  </button>
  <span v-if="failed" role="status" class="no">could not be played</span>
</template>

<style scoped>
.hear { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; margin-right: 8px; padding: 0 10px; font: inherit; font-size: 14px; font-weight: 700; color: var(--fg); background: none; border: 1px solid var(--fg); cursor: pointer; vertical-align: middle; }
.hear:hover, .hear.on { border-color: var(--ac); color: var(--ac); }
.no { margin-right: 8px; }
</style>
