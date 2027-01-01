<script setup lang="ts">
import config from "../../../../../w1913.config";

import { ldScript, webPageLd } from "../../../shared/structured";

const aboutDescription = "What W1913 is: the 1913 Webster's from Project Gutenberg eBook #29765, its gaps, its public-domain licence, and its privacy.";
useSeoMeta({ title: "About", description: aboutDescription, ogDescription: aboutDescription, twitterDescription: aboutDescription });
useHead({ script: [ldScript(webPageLd({ type: "AboutPage", url: `${config.site.url}/about`, name: "About W1913", description: aboutDescription, modified: useRuntimeConfig().public.buildDate as string }), "ld-page")] });
</script>

<template>
  <article class="about">
    <h1 class="title">About</h1>
    <div aria-hidden="true" class="bar" />
    <p>
      W1913 is a writer's tool built on <i>Webster's Revised Unabridged Dictionary</i> (1913, ed. Noah Porter): a
      dictionary from before modern lexicography trimmed its quotations and its essays on how near-synonyms differ.
    </p>

    <h2>What the 1913 Webster's is</h2>
    <p>
      It descends from Noah Webster's <i>American Dictionary of the English Language</i> of 1828, which the Merriam
      brothers bought and kept revising after Webster's death. The edition known as "Webster's 1913" is largely the
      text of the 1890 <i>Webster's International Dictionary</i>, edited by Noah Porter, a former president of Yale,
      with a supplement of newer words. Merriam had already replaced it with the larger <i>New International</i> of
      1909, but this is the version that is out of copyright, and so the one that was typed into a computer and
      shared freely.
    </p>

    <h2>Why writers like it</h2>
    <p>
      Its definitions are written to be read, not just consulted. Where a modern dictionary says what a word means,
      the 1913 Webster's often shows how it feels: <NuxtLink to="/sublime" class="x">sublime</NuxtLink> is "lifted
      up; high in place; exalted aloft". It quotes Shakespeare, Milton, Dryden, and the Bible to show words in use,
      and it carries more than six hundred short essays on how near-synonyms differ, such as
      <NuxtLink to="/synonyms/compare?w=abandon,desert,forsake" class="x">abandon, desert, and forsake</NuxtLink>.
      Its vocabulary reaches back into the poetic, the obsolete, and the trades. James Somers's 2014 essay "You're
      probably using the wrong dictionary" made the case for it to a new generation of writers.
    </p>

    <h2>What it isn't</h2>
    <p>
      It is not the <i>Oxford English Dictionary</i>. The OED is a historical dictionary: it traces each sense of a
      word from its first recorded use with dated quotations, and it is far larger and still being revised. Nor is
      it a modern dictionary. It has no words coined after about 1910 (no <i>petrichor</i>, no <i>radio</i> in its
      modern sense), its science and medicine are a century out of date, its usage notes describe the English of
      its time, and some definitions reflect that time's attitudes. In this transcription its pronunciations and its
      Greek are mostly lost. Use it for the texture and history of a word; check a current dictionary for what a
      word means today.
    </p>

    <h2>The text</h2>
    <p>
      Every word comes from <a :href="config.site.source.url" class="x">{{ config.site.source.name }}</a>, which Project Gutenberg catalogues as public domain in the
      USA. Its Greek and some symbols were never transcribed; where they are missing, the dictionary shows the gap rather than
      guessing. Typos are corrected only after a person checks them against the printed page.
    </p>
    <h2 id="sounds">Sounds like</h2>
    <p>
      The one thing not from the 1913: the plain "sounds like" spelling under some headwords (<i>sublime</i>: suh-BLYME, the
      stressed syllable in capitals). The Gutenberg text keeps each word's syllables and stress but lost its vowel marks, so it
      cannot say how a vowel sounds. These spellings come from the
      <a href="https://github.com/cmusphinx/cmudict" class="x">CMU Pronouncing Dictionary</a> (Carnegie Mellon University,
      BSD-style licence), and give modern American pronunciation, not the 1913's. A word gets one only when CMU has it and agrees
      with the 1913 on its syllables and stress: about a quarter of the headwords.
    </p>
    <p>
      For about half the headwords CMU has nothing: the rarer, older and more learned words. There the sounds are
      <b>a guess from the spelling</b>, worked out by the rules of <a href="https://github.com/espeak-ng/espeak-ng" class="x">eSpeak NG</a>,
      an open-source speech program, and kept only where the guess puts the stress where the 1913 prints it. Every such word says
      "a guess from the spelling" beside it. Tried on words CMU does have, the guess gives CMU's sounds exactly for six words in
      ten, and puts the main stress on the same syllable for nineteen in twenty; most misses are an unstressed vowel. Where the
      guess and the 1913's stress disagree, the word has no "sounds like" at all.
    </p>
    <h2 id="school">A 1913 school dictionary</h2>
    <p>
      For about 12,500 entries the sounds come from 1913 after all, by way of a second book:
      <a href="https://archive.org/details/websterssecondar0000unse_h0c0" class="x"><i>Webster's Secondary-School Dictionary</i></a>
      (G. &amp; C. Merriam Co., 1913; public domain), abridged from the same publisher's unabridged dictionary and printed with
      every vowel marked (<i>avatar</i>: ăv″ȧ-tär′). It is used where CMU has nothing that agrees with the 1913's stress, in
      place of a guess, and each such word says "from a 1913 school dictionary" beside it.
    </p>
    <p>
      The marks were read from the Internet Archive's scan by an AI model (Claude), ahead of time and not when you look a word
      up. Every page was read twice, independently. The two readings gave the same marks for 93 entries in 100; where they
      differed only in the weight of an accent the difference was settled by rule, and the remaining 745 entries were read a
      third time from an enlarged picture. The 257 that still had no two readings alike are not used. The marks are then turned
      into the same sound symbols CMU uses, so the recorded voices can say them: said in modern American sounds, then, but with
      the vowels and stress the 1913 book prints. Tried on the 18,422 words both sources have, the result matches CMU in every
      consonant and in the stressed vowel for 84 words in 100, and in every sound for 74. As with CMU, a word is kept only
      where it agrees with the stress this dictionary prints. No reading of 32,000 entries is free of slips: if a word sounds
      wrong, <a :href="config.site.repo + '/issues'" class="x">say so</a>.
    </p>
    <h2>Licence</h2>
    <p>
      The text is in the public domain. Our structured edition of it is dedicated to the public domain under CC0 1.0,
      and the code is MIT-licensed. Source: <a :href="config.site.repo" class="x">{{ config.site.repo.replace("https://", "") }}</a>.
    </p>
    <h2>A dictionary of its time</h2>
    <p>
      Definitions are shown as printed in 1913. Some are dated, and some reflect the attitudes of their time; they
      are not rewritten.
    </p>
    <h2 id="offline">Offline</h2>
    <p>
      You can keep the dictionary on this device and look words up with no connection: on a plane, or in a cabin. It
      saves about 25 MB in this browser (every definition and phrase, and the period check's word list). Offline, a
      word's page shows its senses and phrases; quotations, etymologies, synonyms, rhymes and search still need a
      connection. While the copy is on, each recorded pronunciation you play is kept too, so a word you have heard can be
      heard again offline; a word you have not heard is read by your device's voice. Nothing is saved until you ask, and
      you can remove it again here.
    </p>
    <ClientOnly><OfflineControl /></ClientOnly>
    <h2 id="recordings">Recorded pronunciations</h2>
    <p>
      Where a headword has a "sounds like", <b>Say it</b> plays a recording of it in one of three voices, which you choose in <NuxtLink to="/about/preferences#voice" class="x">Preferences</NuxtLink>. The recordings are made
      from the word's sounds as given above (CMU's, or for a word marked so, the guess from its spelling); the voice itself is never
      given the spelling. They are
      modern American, like the spellings above (the third voice is British, saying the same American sounds). The voices are those of
      <a href="https://huggingface.co/hexgrad/Kokoro-82M" class="x">Kokoro</a>, an open-source speech model (Apache 2.0), run
      on our own computer; no speech service is involved. A word with no recording is read by your own device, from its
      spelling, and that is a guess: the button says so.
    </p>
    <h2 id="meaning">Search by meaning</h2>
    <p>
      <NuxtLink to="/search?m=a+soft+whispering+sound" class="x">Search by meaning</NuxtLink> takes a description in your own
      words and finds the definitions nearest to it. A small open-source language model
      (<a href="https://huggingface.co/BAAI/bge-small-en-v1.5" class="x">bge-small-en-v1.5</a>, MIT licence) turns your
      description, and each of the dictionary's 150,000 definitions, into a list of numbers; definitions whose numbers lie
      close to yours come first. The order is the model's judgement, not Webster's, and it is sometimes wrong: on a trial of
      48 descriptions it put a fitting word in the first ten for 38, where searching the words of the definitions managed 21.
      It writes nothing: every definition shown is the 1913 text. The model runs on our own server, and your description is
      not sent to anyone else.
    </p>
    <h2 id="privacy">Privacy</h2>
    <p>
      No accounts and no cookies. What you type is never sent to an outside AI service, the site's server keeps no log of
      the words you look up, and what you save stays in your browser. Visits are counted with Plausible, which uses no
      cookies. The <NuxtLink to="/about/privacy" class="x">privacy page</NuxtLink> sets out all of it: what the server
      keeps, what your browser keeps, and what is sent anywhere else.
    </p>
  </article>
</template>

<style scoped>
.about { max-width: 720px; margin-top: 28px; font-size: 19px; line-height: 1.55; }
.title { margin: 0; font-size: clamp(56px, 9vw, 120px); line-height: .9; font-weight: 700; letter-spacing: -.045em; }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 28px 0 24px; }
h2 { margin: 40px 0 0; padding-top: 16px; border-top: 1px solid var(--fg); font-size: 24px; }
p { margin: 12px 0 0; }
</style>
