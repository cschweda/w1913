<script setup lang="ts">
// A word shown without the network (app/composables/useOffline.ts): its
// senses and phrases from the saved static shards, looked up as the site
// looks words up (inflections and phrases included). Plain text: the
// quotations, etymology, synonyms and links of the full page need the network.
import { entryPath } from "../../shared/fold";
import type { Result } from "../../../../packages/lookup/src/index.ts";

const props = defineProps<{ word: string }>();
const result = ref<Result | null>(null);
const state = ref<"loading" | "found" | "missing">("loading");

async function load() {
  state.value = "loading";
  try {
    result.value = await shardLookup().lookup(props.word.replace(/-/g, " "));
  } catch {
    result.value = null;
  }
  state.value = result.value ? "found" : "missing";
}
onMounted(load);
watch(() => props.word, load);
useHead({ title: () => result.value?.headword ?? "Offline" });
const text = (s: string) => s.replace(/--/g, "—");
/** The recording of this word, if it was heard while the offline copy was on (useVoice.ts keeps those). */
const clip = computed(() => (result.value ? heardClip(result.value.slug) : null));
</script>

<template>
  <div class="oe">
    <p class="cap banner" role="status">Offline: showing the copy saved on this device</p>
    <p v-if="state === 'loading'" class="m">Looking it up…</p>
    <template v-else-if="result">
      <h1 class="hw">{{ result.headword }}</h1>
      <p v-if="result.via" class="from"><i>{{ result.via }}</i> is a form of <b>{{ result.headword }}</b>.</p>
      <div aria-hidden="true" class="bar" />
      <SayIt :key="result.slug" :word="result.headword" :clip="clip" />
      <section v-for="(e, i) in result.entries" :key="i" class="sec">
        <h2 class="hh">{{ result.headword }} <abbr v-if="e.pos">{{ e.pos }}</abbr></h2>
        <ol class="s">
          <li v-for="(s, j) in e.senses" :key="j" :value="s.n ?? j + 1">
            <p v-if="s.text" class="st">{{ text(s.text) }}</p>
            <ol v-if="s.sub.length" class="sub">
              <li v-for="x in s.sub" :key="x.letter"><p class="st">{{ text(x.text) }}</p></li>
            </ol>
          </li>
        </ol>
        <dl v-if="e.phrases.length" class="cl">
          <div v-for="p in e.phrases" :key="p.anchor" class="ci">
            <dt><dfn>{{ p.phrases.join(", ") }}</dfn></dt>
            <dd><p class="st">{{ text(p.definition) }}</p></dd>
          </div>
        </dl>
      </section>
      <p class="m more">Quotations, etymology, synonyms and rhymes are on the full page, <NuxtLink :to="entryPath(result.slug)" class="x">when there is a connection</NuxtLink>.</p>
    </template>
    <template v-else>
      <h1 class="hw small">No connection</h1>
      <div aria-hidden="true" class="bar" />
      <p class="lede">“{{ word.replace(/-/g, " ") }}” could not be opened. Either it is not in this dictionary, or the dictionary has not been saved on this device.</p>
      <p class="m">With a connection, the <NuxtLink to="/about#offline" class="x">About page</NuxtLink> can keep a copy here.</p>
    </template>
  </div>
</template>

<style scoped>
.oe { max-width: 860px; container-type: inline-size; }
.banner { margin: 0 0 20px; padding: 8px 12px; border: 1px solid var(--mu); display: inline-block; }
.hw { margin: 0; font-size: clamp(44px, 11vw, 140px); line-height: .95; font-weight: 700; letter-spacing: -.045em; overflow-wrap: anywhere; }
.hw.small { font-size: clamp(40px, 8vw, 96px); }
.from { margin: 12px 0 0; font-size: 18px; color: var(--mu); }
.from b { color: var(--fg); }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 24px 0 20px; }
.lede { font-size: 20px; line-height: 1.5; margin: 0; }
.cl { margin: 24px 0 0; padding-top: 16px; border-top: 1px solid var(--ln); }
.more { margin-top: 32px; }
</style>
