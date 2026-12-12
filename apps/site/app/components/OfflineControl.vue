<script setup lang="ts">
// "Keep W1913 on this device" (app/composables/useOffline.ts): the visitor's
// choice, with progress and a way back. Hidden where the browser cannot do it.
const { supported, state, progress, message, keep, remove } = useOffline();
const percent = computed(() => (progress.value.total ? Math.round((progress.value.done / progress.value.total) * 100) : 0));
</script>

<template>
  <div v-if="supported" class="off">
    <p v-if="state === 'on'" class="st"><b>On this device.</b> Words open without a connection.</p>
    <div class="row">
      <button v-if="state !== 'on'" type="button" class="btn go" :disabled="state === 'saving'" @click="keep">
        {{ state === "saving" ? "Saving…" : state === "error" ? "Try again" : "Keep W1913 on this device" }}
      </button>
      <button v-else type="button" class="btn" @click="remove">Remove it from this device</button>
      <span v-if="state === 'saving' && progress.total" class="pg">
        <progress :value="progress.done" :max="progress.total" aria-label="Saving the dictionary" />
        {{ percent }}%
      </span>
    </div>
    <p class="msg" role="status">{{ message }}</p>
  </div>
  <p v-else class="msg">This browser cannot keep a copy (it needs service workers and a secure connection).</p>
</template>

<style scoped>
.off { margin-top: 16px; }
.st { margin: 0 0 10px; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; }
.go { background: var(--ac); color: var(--on); border-color: var(--ac); font-size: 16px; font-weight: 700; }
.go:hover:not(:disabled) { background: transparent; color: var(--ac); }
.btn:disabled { opacity: .6; cursor: progress; }
.pg { display: inline-flex; align-items: center; gap: 10px; font-size: 15px; color: var(--mu); font-variant-numeric: tabular-nums; }
progress { width: 160px; height: 8px; accent-color: var(--ac); }
.msg { min-height: 1.5em; margin: 10px 0 0; font-size: 15px; color: var(--mu); }
</style>
