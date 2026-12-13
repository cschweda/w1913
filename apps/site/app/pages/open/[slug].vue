<script setup lang="ts">
// /open/<headword>: reading the dictionary (v0.18.1). The book opened at a
// place: a page of consecutive headwords with their full entries, as
// printed, to read rather than to look something up. "Open somewhere else"
// goes to a new random place (/w/open); "Turn the page" carries on in
// dictionary order. The entries are the same HTML as on their own pages.
import config from "../../../../../w1913.config";
import { entryPath } from "../../../shared/fold";
import { prosodyOf } from "../../../shared/prosody";
import type { Opening, ReaderEntry } from "../../../shared/reader";

const route = useRoute();
const slug = computed(() => String(route.params.slug ?? ""));
const { data, error } = await useFetch<Opening>(() => `/_w/open/${slug.value}`, { key: () => `open-${slug.value}` });
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: "No such place in the dictionary", fatal: true });

const first = computed(() => data.value!.words[0]?.headword ?? "");
const last = computed(() => data.value!.words.at(-1)?.headword ?? "");
const shownMarked = (m: string | null, fallback: string) => (m ? m.replace(/\*/g, "·").replace(/"/g, "″").replace(/`/g, "′") : fallback);
// Each word as on its own page (v0.21.2): the word plainly, then its syllables
// with the stress marked, how it sounds, and a button to hear it.
const prosody = computed(() => Object.fromEntries(data.value!.words.flatMap((w) => w.entries).map((e) => [e.id, prosodyOf(e.headword_marked)])));
const anyClip = computed(() => data.value!.words.some((w) => w.entries.some((e) => e.clip)));
/** Say it on a word's first entry, and on a later one only when it is said differently ("record" the noun and the verb). */
const says = (entries: ReaderEntry[], i: number) => i === 0 || (!!entries[i]!.clip && entries[i]!.clip !== entries[0]!.clip);
/** "about a third of the way through", in plain words. */
const placeText = computed(() => {
  const p = data.value!.place;
  if (p < 0.02) return "at the very beginning";
  if (p > 0.98) return "at the very end";
  return `${Math.round(p * 100)}% of the way through`;
});
const title = computed(() => `${first.value} to ${last.value}: reading the dictionary`);
useSeoMeta({
  title,
  description: () => `The 1913 Webster's opened at ${first.value}: ${data.value!.words.map((w) => w.headword).join(", ")}.`,
  // A reading page repeats entries that have their own addresses, so it is not for search engines.
  robots: "noindex, follow",
});
useHead({ link: [{ rel: "canonical", href: `${config.site.url}/open/${slug.value}`, key: "canonical" }] });
</script>

<template>
  <div v-if="data" class="read">
    <header class="top">
      <p class="cap">Reading the dictionary</p>
      <h1 class="run">
        <span>{{ first }}</span><span aria-hidden="true" class="dash"> — </span><span class="vh"> to </span><span>{{ last }}</span>
      </h1>
      <p class="where">{{ placeText }}</p>
      <nav class="turn" aria-label="Move through the dictionary">
        <a href="/w/open" rel="nofollow" class="btn any">Open somewhere else</a>
        <NuxtLink v-if="data.next" :to="`/open/${data.next}`" class="btn">Turn the page <span aria-hidden="true">→</span></NuxtLink>
        <NuxtLink v-if="data.prev" :to="`/open/${data.prev}`" class="btn">
          <span aria-hidden="true">←</span> Back a page
        </NuxtLink>
      </nav>
      <p v-if="anyClip" class="voices"><VoicePicker /> <span class="vn">for every “Say it” on this page</span></p>
    </header>

    <article v-for="w in data.words" :key="w.slug" class="word">
      <section v-for="(e, i) in w.entries" :key="e.id" class="ent" :aria-labelledby="`r-${e.id}`">
        <h2 :id="`r-${e.id}`" class="rh">
          <NuxtLink v-if="i === 0" :to="entryPath(w.slug)" class="rl">{{ e.headword }}</NuxtLink>
          <template v-else>{{ e.headword }}</template>
          <abbr v-if="e.pos" :title="e.pos_title ?? undefined">{{ e.pos }}</abbr>
        </h2>
        <div class="pron">
          <SayIt v-if="says(w.entries, i)" bare :word="e.headword" :clip="e.clip" :slug="w.slug" :source="e.sounds_guess" class="rsay" />
          <p class="pros">
            <span v-if="prosody[e.id] && prosody[e.id]!.syllables.length > 1" aria-hidden="true" class="syls">
              <template v-for="(s, k) in prosody[e.id]!.syllables" :key="k"><span v-if="k" class="dot">·</span><span :class="['syl', `s${s.stress}`]">{{ s.text }}</span></template>
            </span>
            <span v-if="prosody[e.id]" class="pt">{{ prosody[e.id]!.summary }}</span>
            <span v-if="e.sounds" class="pt">sounds like <b class="sl">{{ e.sounds }}</b> <span v-if="e.sounds_guess === 1" class="src">(a guess from the spelling: <NuxtLink to="/about#sounds" class="x">how</NuxtLink>)</span><span v-else-if="e.sounds_guess === 2" class="src">(from a 1913 school dictionary: <NuxtLink to="/about#school" class="x">how</NuxtLink>)</span><span v-else class="src">(modern American, <NuxtLink to="/about#sounds" class="x">CMU</NuxtLink>)</span></span>
          </p>
        </div>
        <!-- Rendered at import from the edition (shared/render.ts); all text escaped there. -->
        <div v-html="e.meta_html" />
        <div v-html="e.body_html" />
      </section>
    </article>

    <nav class="turn foot" aria-label="Move through the dictionary, again">
      <NuxtLink v-if="data.next" :to="`/open/${data.next}`" class="btn any">Turn the page <span aria-hidden="true">→</span></NuxtLink>
      <a href="/w/open" rel="nofollow" class="btn">Open somewhere else</a>
      <NuxtLink v-if="data.prev" :to="`/open/${data.prev}`" class="btn"><span aria-hidden="true">←</span> Back a page</NuxtLink>
    </nav>
  </div>
</template>

<style scoped>
.read { max-width: 760px; margin-top: clamp(16px, 4vh, 48px); }
.top { padding-bottom: 28px; border-bottom: 1px solid var(--fg); }
.run { margin: 10px 0 0; font-size: clamp(32px, 6vw, 64px); font-weight: 700; letter-spacing: -.04em; line-height: 1.05; }
.dash { color: var(--ac); }
.where { margin: 10px 0 0; font-size: 15px; color: var(--mu); }
.turn { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.turn .btn { display: inline-flex; align-items: center; gap: 8px; }
.any { background: var(--ac); color: var(--on); border-color: var(--ac); font-weight: 700; }
.any:hover { background: transparent; color: var(--ac); }
.word { padding: 36px 0 40px; border-bottom: 1px solid var(--ln); }
.ent + .ent { margin-top: 32px; }
.rh { margin: 0 0 6px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; font-size: clamp(28px, 4.4vw, 40px); font-weight: 700; letter-spacing: -.03em; line-height: 1.1; }
.rh abbr { font-size: 18px; font-weight: 400; letter-spacing: 0; color: var(--mu); text-decoration: none; }
.rl { border-bottom: 3px solid var(--ac); }
.voices { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 18px 0 0; }
.vn { font-size: 14px; color: var(--mu); }
.pron { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; margin: 10px 0 14px; }
.rsay { margin: 0; }
.pros { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin: 0; }
.syls { font-size: 20px; letter-spacing: .01em; }
.dot { margin: 0 6px; color: var(--mu); }
.syl.s0 { color: var(--mu); }
.syl.s1 { color: var(--fg); font-weight: 700; box-shadow: inset 0 -3px 0 var(--ac); }
.syl.s2 { color: var(--fg); font-weight: 500; box-shadow: inset 0 -1px 0 var(--mu); }
.pt { font-size: 14px; color: var(--mu); }
.sl { color: var(--fg); }
.rl:hover { color: var(--ac); }
.foot { margin-top: 40px; }
</style>
