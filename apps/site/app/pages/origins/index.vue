<script setup lang="ts">
// /origins: the languages the etymologies name first, with how many words each has (v0.18.0).
import config from "../../../../../w1913.config";
import { ldScript, webPageLd } from "../../../shared/structured";

interface Row { code: string; name: string; abbr: string; pages: number }
const { data } = await useFetch<Row[]>("/_w/origins", { key: "origins" });
const description = "Browse the 1913 Webster's by where its words came from: Latin, French, Greek, Old English, Icelandic, Arabic and 30 more languages, as the etymologies name them.";
useSeoMeta({ title: "Origins", description, ogDescription: description });
useHead({ script: [ldScript(webPageLd({ type: "CollectionPage", url: `${config.site.url}/origins`, name: "Origins · W1913", description, modified: useRuntimeConfig().public.buildDate as string }), "ld-page")] });
</script>

<template>
  <div class="page">
    <h1 class="title">Origins</h1>
    <div aria-hidden="true" class="bar" />
    <p class="lede">
      Words by the language their etymology names first. The dictionary prints an etymology from the nearest source
      back (<i>F. sublime, fr. L. sublimis</i>), so the first language is usually the one a word came into English
      from. Each opens its words, in dictionary order, and a card deck.
    </p>
    <ul class="labels">
      <li v-for="o in data ?? []" :key="o.code">
        <NuxtLink :to="`/origins/${o.code}`" class="x">{{ o.name }}</NuxtLink>
        <span class="n">{{ o.pages.toLocaleString("en-US") }}</span>
      </li>
    </ul>
    <p class="m note">
      This reads the printed line and nothing more: about half the entries have an etymology, and those that only
      say “Etymol. uncertain” or build a word from a prefix name no language and are not listed.
    </p>
  </div>
</template>

<style scoped>
.page { max-width: 1040px; }
.title { margin: 0; font-size: clamp(48px, 9vw, 120px); line-height: .9; font-weight: 700; letter-spacing: -.045em; }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 28px 0 24px; }
.lede { max-width: 720px; margin: 0 0 28px; font-size: 19px; line-height: 1.5; }
.labels { list-style: none; margin: 0; padding: 0; columns: 3 220px; column-gap: 32px; font-size: 18px; border-top: 1px solid var(--fg); }
.labels li { break-inside: avoid; display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--ln); }
.n { color: var(--mu); font-size: 15px; font-variant-numeric: tabular-nums; }
.note { max-width: 720px; margin-top: 24px; }
</style>
