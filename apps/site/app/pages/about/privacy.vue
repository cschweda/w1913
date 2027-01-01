<script setup lang="ts">
// What the site knows about a visitor, said plainly (v0.22.0). Every statement
// here is a fact about the code or the server: change one, change the other in
// the same commit. Sources: nuxt.config.ts (the content security policy and
// Plausible), utils/track.ts (the goals), docs/nginx-site.conf (the logs),
// server/utils/meaning.ts (search by meaning), the composables (what the
// browser keeps).
import config from "../../../../../w1913.config";
import { ldScript, webPageLd } from "../../../shared/structured";

const description = "What W1913 keeps and where: nothing you type goes to an outside AI service, the server logs no lookups, and saved words stay in your browser.";
useSeoMeta({ title: "Privacy", description, ogDescription: description, twitterDescription: description });
useHead({ script: [ldScript(webPageLd({ type: "WebPage", url: `${config.site.url}/about/privacy`, name: "Privacy · W1913", description, modified: useRuntimeConfig().public.buildDate as string }), "ld-page")] });
</script>

<template>
  <article class="about">
    <h1 class="title">Privacy</h1>
    <div aria-hidden="true" class="bar" />
    <p>
      W1913 has no accounts, sets no cookies, and shows no advertising. This page says what is kept, where, and what
      is sent anywhere else. It is short because there is not much.
    </p>

    <h2 id="ai">Nothing goes to an outside AI</h2>
    <p>
      Nothing you type here is sent to ChatGPT, Claude, Gemini or any other AI service. The site does use two
      small open-source models, and both work without sending your words anywhere:
    </p>
    <ul>
      <li>
        <b><NuxtLink to="/about#meaning" class="x">Search by meaning</NuxtLink></b> runs a small model
        (<a href="https://huggingface.co/BAAI/bge-small-en-v1.5" class="x">bge-small-en-v1.5</a>) on the site's own server.
        It turns your description into a list of numbers and compares it with the same kind of list for each definition.
        It can only compare: it writes nothing, it keeps nothing, and your description goes no further than the server.
      </li>
      <li>
        <b><NuxtLink to="/about#recordings" class="x">The recorded voices</NuxtLink></b> were made ahead of time, on the
        maker's own computer, from the dictionary's words. Pressing “Say it” fetches a finished recording; nothing is
        generated when you press it.
      </li>
    </ul>
    <p>
      One exception is your own device. A word with no recording is read aloud by your browser's built-in voice. The
      site asks for a voice that works on the device itself, but where a browser has none, that browser may send the
      word to its maker to be spoken. The caption “your device's voice” marks those words.
    </p>

    <h2 id="server">What the server keeps</h2>
    <ul>
      <li><b>No record of what you look up.</b> The web server's request log is switched off, for the site and for the recordings, and the site itself writes no log of pages or searches.</li>
      <li><b>Errors only.</b> If the server fails to answer, it notes the failure, which can include the address that failed.</li>
      <li>
        <b>A short count, in memory.</b> To stop one computer from flooding the site, the server counts how many requests
        each internet address has made in the last few seconds. It keeps the count only, never what was asked for, and
        never on disk; it is gone when the count runs down or the site restarts.
      </li>
      <li><b>Nothing about you.</b> There are no accounts, so there is no name, email address or password to keep.</li>
    </ul>

    <h2 id="browser">What your browser keeps</h2>
    <p>Everything personal stays on your own device, in this browser, and is never sent to the server:</p>
    <ul>
      <li><b>Your saved words, lists and card progress</b> (<NuxtLink to="/saved" class="x">Saved words and lists</NuxtLink>).</li>
      <li><b>Your choices</b> (<NuxtLink to="/about/preferences" class="x">Preferences</NuxtLink>): the light or dark theme, and which recorded voice you prefer.</li>
      <li><b>Your trail</b> of recently visited words, which is forgotten when you close the tab.</li>
      <li>
        <b>The offline copy</b>, only if you ask for it (<NuxtLink to="/about#offline" class="x">Use it offline</NuxtLink>):
        the dictionary's text, the recordings you have played, and a note of which words those were.
      </li>
    </ul>
    <p>
      Because it lives in your browser, it does not follow you to another device, and clearing this site's data in your
      browser's settings removes all of it. The saved-words page can export your lists first.
    </p>

    <h2 id="counting">What is sent elsewhere</h2>
    <p>
      One thing: visits are counted with <a href="https://plausible.io/data-policy" class="x" rel="noopener">Plausible</a>,
      a European analytics service that uses no cookies and keeps nothing in your browser. It is told:
    </p>
    <ul>
      <li>which page was opened (for an entry, that is the word), and the site you came from;</li>
      <li>your browser, the kind of device, and your country, worked out from your internet address, which it does not keep;</li>
      <li>
        that one of four things happened: a search (which kind, and whether it found anything), a press of “Say it”
        (which voice), saving the dictionary on a device, or a page that was asked for and is not there.
      </li>
    </ul>
    <p>
      It is never told what you typed into a search: the site removes that from the address before anything is sent. It
      cannot tell one day's visitor from the next, and it cannot follow you to other sites. A browser extension that
      blocks Plausible stops the counting and breaks nothing.
    </p>
    <p>Apart from that script, every file the site loads comes from this site.</p>

    <h2 id="open">Check it yourself</h2>
    <p>
      The site is open source, so none of this has to be taken on trust: the
      <a :href="config.site.repo" class="x">source is on GitHub</a>, each release is in the
      <a :href="`${config.site.repo}/blob/main/CHANGELOG.md`" class="x">changelog</a>, and the dictionary's text comes from
      <a :href="config.site.source.url" class="x">{{ config.site.source.name }}</a>.
    </p>
  </article>
</template>

<style scoped>
.about { max-width: 720px; margin-top: 28px; font-size: 19px; line-height: 1.55; }
.title { margin: 0; font-size: clamp(56px, 9vw, 120px); line-height: .9; font-weight: 700; letter-spacing: -.045em; }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 28px 0 24px; }
h2 { margin: 40px 0 0; padding-top: 16px; border-top: 1px solid var(--fg); font-size: 24px; }
p { margin: 12px 0 0; }
ul { margin: 12px 0 0; padding-left: 22px; }
li { margin-top: 8px; }
</style>
