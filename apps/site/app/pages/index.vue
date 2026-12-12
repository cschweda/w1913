<script setup lang="ts">
// The home page is the search: front and centre, with a three-part guide to
// the ways in (DESIGN.md §4, "One-step lookup").
import config from "../../../../w1913.config";
import { entryPath } from "../../shared/fold";

useSeoMeta({ title: config.site.title, ogTitle: config.site.title, ogUrl: `${config.site.url}/` });
const examples = config.site.examples;
// Today (v0.18.0): the word of the day and the day's synonym essay (server/utils/today.ts).
interface Today {
  word: { date: string; slug: string; anchor: string; headword: string; marked: string | null; pos: string | null; posTitle: string | null; senses: string[]; quote: { text: string; author: string; key: string } | null } | null;
  essay: { slug: string; headword: string; anchor: string; title: string } | null;
}
const { data: today } = await useFetch<Today>("/_w/today", { key: "today" });
const shownMarked = (m: string | null, fallback: string) => (m ? m.replace(/\*/g, "·").replace(/"/g, "″").replace(/`/g, "′") : fallback);
const dateText = computed(() => (today.value?.word ? new Date(`${today.value.word.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : ""));
useHead({ link: [{ rel: "alternate", type: "application/atom+xml", title: "W1913: word of the day", href: "/feed.xml" }] });
const host = config.site.url.replace(/^https?:\/\//, "");
</script>

<template>
  <div class="home">
    <SearchBox size="hero" autofocus />
    <div aria-hidden="true" class="bar" />

    <ol class="ways" aria-label="Ways to look up a word">
      <li>
        <span class="num">1</span>
        <span class="what">Type a word in the box</span>
        <span class="how">Suggestions appear as you type; Enter opens the closest.</span>
      </li>
      <li>
        <span class="num">2</span>
        <span class="what">Or use the address bar</span>
        <span class="how url">{{ host }}/<b>sublime</b></span>
      </li>
      <li>
        <span class="num">3</span>
        <span class="what">Press <kbd>/</kbd> anywhere</span>
        <span class="how">to come back to the search, from any page.</span>
      </li>
    </ol>

    <p class="try"><span class="cap">Try</span>
      <template v-for="(w, i) in examples" :key="w"><span v-if="i" aria-hidden="true"> · </span><NuxtLink :to="`/${w}`" class="x">{{ w }}</NuxtLink></template>
    </p>

    <section v-if="today?.word" class="today" aria-labelledby="today-h">
      <div class="day">
        <h2 id="today-h" class="cap">Word of the day <span class="date">{{ dateText }}</span></h2>
        <p class="tw">
          <NuxtLink :to="entryPath(today.word.slug)" class="twl">{{ today.word.headword }}</NuxtLink>
          <span class="tm"><span aria-hidden="true">{{ shownMarked(today.word.marked, today.word.headword) }}</span> <abbr v-if="today.word.pos" :title="today.word.posTitle ?? undefined">{{ today.word.pos }}</abbr></span>
        </p>
        <p class="ts">{{ today.word.senses[0] }}</p>
        <blockquote v-if="today.word.quote" class="tq">
          <p>{{ today.word.quote.text }}</p>
          <footer><cite><NuxtLink :to="`/author/${today.word.quote.key}`" class="x">{{ today.word.quote.author }}</NuxtLink></cite></footer>
        </blockquote>
        <p class="more"><NuxtLink :to="entryPath(today.word.slug)" class="t x">The full entry →</NuxtLink> <a href="/feed.xml" class="t x">A word a day by feed</a></p>
      </div>
      <div class="side">
        <div>
          <h2 class="cap">Something you did not ask for</h2>
          <p class="sp"><a href="/w/random" rel="nofollow" class="btn rnd">A word at random</a></p>
          <p class="sm">Or a deck of twenty: <NuxtLink to="/cards" class="x">Cards</NuxtLink>. By trade or usage: <NuxtLink to="/label" class="x">Labels</NuxtLink>. By language: <NuxtLink to="/origins" class="x">Origins</NuxtLink>.</p>
        </div>
        <div v-if="today.essay">
          <h2 class="cap">Today's fine distinction</h2>
          <p class="et"><NuxtLink :to="`${entryPath(today.essay.slug)}#${today.essay.anchor}-syn`" class="x">{{ today.essay.title }}</NuxtLink></p>
          <p class="sm">One of the dictionary's 624 essays on how near-synonyms differ. <NuxtLink to="/synonyms" class="x">All of them</NuxtLink>.</p>
        </div>
      </div>
    </section>

    <p class="lede">
      <i>Webster's Revised Unabridged Dictionary</i> (1913): 113,409 entries with their quotations, etymologies, and
      essays on how near-synonyms differ, read the way a writer reads it.
    </p>
  </div>
</template>

<style scoped>
.home { max-width: 1040px; margin-top: clamp(24px, 6vh, 72px); }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 28px 0 40px; }
.ways { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); border-top: 1px solid var(--fg); }
.ways li { display: grid; grid-template-rows: auto auto 1fr; gap: 6px; padding: 20px 24px 24px 0; border-bottom: 1px solid var(--ln); }
.num { font-size: 56px; font-weight: 700; line-height: 1; color: var(--ac); letter-spacing: -.04em; }
.what { font-size: 20px; font-weight: 700; }
.how { font-size: 16px; line-height: 1.45; color: var(--mu); }
.url { font-size: 20px; color: var(--fg); }
.url b { color: var(--ac); }
kbd { font: inherit; font-weight: 700; padding: 0 8px; border: 1px solid var(--fg); }
.try { margin: 32px 0 0; font-size: 20px; }
.try .cap { margin-right: 16px; }
/* Today: the word of the day beside two smaller invitations; one column on a phone. */
.today { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 0 48px; margin-top: 48px; border-top: 1px solid var(--fg); }
.day, .side > div { padding: 20px 0 24px; }
.side > div + div { border-top: 1px solid var(--ln); }
.today h2 { margin: 0; font-weight: 400; }
.date { margin-left: 10px; letter-spacing: 0; text-transform: none; font-size: 13px; }
.tw { margin: 10px 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; }
.twl { font-size: clamp(44px, 7vw, 88px); font-weight: 700; letter-spacing: -.045em; line-height: 1; border-bottom: 4px solid var(--ac); }
.tm { font-size: 18px; color: var(--mu); }
.tm abbr { text-decoration: none; }
.ts { margin: 16px 0 0; max-width: 640px; font-size: 20px; line-height: 1.5; }
.tq { margin: 14px 0 0; padding-left: 16px; max-width: 620px; border-left: 2px solid var(--ln); font-size: 17px; line-height: 1.55; color: var(--mu); }
.tq p { margin: 0; }
.tq footer { margin-top: 2px; font-size: 15px; }
.tq footer::before { content: "\2014\00a0"; }
.tq cite a { color: var(--fg); }
.more { margin: 12px 0 0; display: flex; flex-wrap: wrap; gap: 0 28px; font-size: 16px; }
.sp { margin: 12px 0 0; }
.rnd { display: inline-flex; align-items: center; font-size: 16px; font-weight: 700; }
.sm { margin: 10px 0 0; font-size: 15px; line-height: 1.55; color: var(--mu); }
.sm a { color: var(--fg); }
.et { margin: 10px 0 0; font-size: 22px; font-weight: 700; line-height: 1.3; }
@media (max-width: 820px) { .today { grid-template-columns: 1fr; } .side { border-top: 1px solid var(--ln); } }
.lede { margin: 40px 0 0; max-width: 720px; font-size: 18px; line-height: 1.5; color: var(--mu); }
@media (min-width: 900px) { .ways li + li { padding-left: 24px; border-left: 1px solid var(--ln); } }
</style>
