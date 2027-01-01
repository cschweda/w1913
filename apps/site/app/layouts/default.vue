<script setup lang="ts">
import config from "../../../../w1913.config";

const version = useRuntimeConfig().public.version as string;
const repo = config.site.repo;
const workshop = config.site.workshop;
// For a visitor who keeps the dictionary on their device: refresh the saved copy after a release (useOffline.ts). Otherwise it does nothing.
const { updated } = useOffline();
</script>

<template>
  <div class="site">
    <a href="#main" class="skip">Skip to the entry</a>
    <SiteHeader />
    <main id="main" tabindex="-1" class="pad main">
      <slot />
    </main>
    <footer class="pad foot">
      <nav aria-label="Site links" class="links">
        <a :href="`${repo}/blob/main/CHANGELOG.md`" class="t">W1913 v{{ version }}</a>
        <a :href="`${repo}/blob/main/CHANGELOG.md`" class="t">Changelog</a>
        <NuxtLink to="/about" class="t">About</NuxtLink>
        <NuxtLink to="/about/privacy" class="t">Privacy</NuxtLink>
        <NuxtLink to="/about/preferences" class="t">Preferences</NuxtLink>
        <NuxtLink to="/saved" class="t">Saved words and lists</NuxtLink>
        <NuxtLink to="/about#offline" class="t">Use it offline</NuxtLink>
        <a :href="repo" class="t">Source on GitHub</a>
        <a :href="config.site.source.url" class="t">Project Gutenberg</a>
        <a :href="workshop.url" class="t">{{ workshop.name }}</a>
      </nav>
      <p>
        Webster's Revised Unabridged Dictionary (1913), from <a :href="config.site.source.url" class="x">{{ config.site.source.name }}</a>. The text is in the public
        domain; this edition is <NuxtLink to="/about" class="x">CC0</NuxtLink>. A 1913 dictionary: senses, spellings,
        and attitudes may have changed since.
      </p>
    </footer>
    <!-- Always in the page, so a screen reader announces the text when it arrives. -->
    <div class="upd" role="status">
      <p v-if="updated" class="updin">{{ updated }} <button type="button" class="btn updok" @click="updated = ''">OK</button></p>
    </div>
    <SelectionLookup />
    <UnusualPreview />
  </div>
</template>

<style scoped>
.site { min-height: 100vh; display: flex; flex-direction: column; }
.main { flex: 1; width: 100%; max-width: 1440px; margin: 0 auto; box-sizing: border-box; padding-top: 20px; padding-bottom: 72px; outline: none; }
.foot { border-top: 1px solid var(--ln); padding-top: 20px; padding-bottom: 32px; font-size: 13px; line-height: 1.5; color: var(--mu); }
.foot p { max-width: 860px; margin: 0; }
.links { display: flex; flex-wrap: wrap; gap: 0 28px; margin-bottom: 8px; font-size: 14px; color: var(--fg); }
.links a { border-bottom: 1px solid var(--ac); min-height: 44px; box-sizing: border-box; align-items: flex-end; padding-bottom: 7px; }
.skip { position: absolute; left: 8px; top: -60px; z-index: 50; padding: 10px 14px; background: var(--fg); color: var(--bg); }
.skip:focus { top: 8px; }
.upd { position: fixed; left: 16px; right: 16px; bottom: 16px; z-index: 40; display: flex; justify-content: center; pointer-events: none; }
.updin { pointer-events: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; max-width: 720px; margin: 0; padding: 12px 16px; background: var(--bg); color: var(--fg); border: 1px solid var(--fg); border-left: 6px solid var(--ac); font-size: 15px; line-height: 1.4; }
.updok { min-height: 36px; }
</style>
