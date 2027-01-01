<script setup lang="ts">
// The visitor's choices, in one place (v0.23.0): the voice Say it uses, and
// the theme. Both are kept in this browser (useVoice.ts, the color-mode module).
const description = "Choose the voice that Say it uses, and the light or dark theme.";
// Nothing here to find by searching.
useSeoMeta({ title: "Preferences", description, ogDescription: description, twitterDescription: description, robots: "noindex, follow" });
</script>

<template>
  <article class="about">
    <h1 class="title">Preferences</h1>
    <div aria-hidden="true" class="bar" />
    <p>Your choices are kept in this browser and <NuxtLink to="/about/privacy#browser" class="x">never sent to the server</NuxtLink>.</p>

    <h2 id="voice">Voice</h2>
    <p>The voice that <b>Say it</b> uses for every word. Choose one to hear it say “dictionary”.</p>
    <VoicePicker class="pick" />
    <p>A word with no recording is read by your own device's voice, whichever you choose.</p>

    <h2 id="theme">Theme</h2>
    <div class="pick"><ThemeToggle /></div>
  </article>
</template>

<style scoped>
.about { max-width: 720px; margin-top: 28px; font-size: 19px; line-height: 1.55; }
.title { margin: 0; font-size: clamp(44px, 9vw, 104px); line-height: .9; font-weight: 700; letter-spacing: -.045em; }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 28px 0 24px; }
h2 { margin: 40px 0 0; padding-top: 16px; border-top: 1px solid var(--fg); font-size: 24px; }
p { margin: 12px 0 0; }
.pick { margin-top: 16px; }
</style>
