// node src/generate.ts  --words sublime,record | --sample 60 | --all   [--voices heart,bella] [--audition bf_emma]
// Makes the recorded pronunciations: one clip for each distinct pronunciation
// of a headword, in each voice, under cache/audio/<voice>/<hash>.mp3.
//
// A headword gets a clip only where the CMU Pronouncing Dictionary has it and
// agrees with the 1913's own stress (the same rule as "sounds like";
// apps/site/shared/sounds.ts), so "record" the noun and the verb each get
// their own. The speech model is given phones, never spelling. Clips already
// made are kept: the name is a hash of the phones, so it never goes stale.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";
import config from "../../../w1913.config.ts";
import { VOICES, clipPath, toModelPhones } from "../../../apps/site/shared/audio.ts";
import { agreeing, parseCmu, spoken, type Phones } from "../../../apps/site/shared/sounds.ts";
import { shape } from "./shape.ts";
import { OVERRIDES } from "./overrides.ts";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
const repo = path.resolve(import.meta.dirname, "../../..");
const outRoot = path.join(repo, "cache/audio");

const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : (process.argv[i + 1] ?? ""); };
const voices = arg("voices") ? VOICES.filter((v) => arg("voices")!.split(",").includes(v.id)) : [VOICES[0]!];
// --audition bf_emma,bf_lily: try voices of the model that are not (yet) in VOICES, each under its model name.
for (const model of arg("audition")?.split(",").filter(Boolean) ?? []) voices.push({ id: model, name: model, model, speed: 1 });
const wanted = arg("words")?.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
const sample = arg("sample") ? Number(arg("sample")) : 0;
if (!wanted && !sample && !process.argv.includes("--all")) { console.error("Say what to make: --words a,b  or  --sample 60  or  --all"); process.exit(1); }

// Every distinct pronunciation the edition's headwords have, with the headwords that have it.
const cmu = parseCmu(readFileSync(path.join(repo, "apps/site/data/cmudict-w1913.txt"), "utf8"));
const g2pFile = path.join(repo, "apps/site/data/g2p-w1913.txt");
const g2p = existsSync(g2pFile) ? parseCmu(readFileSync(g2pFile, "utf8")) : new Map<string, Phones[]>();
// The 1913 school dictionary's sounds (tools/secondary), used where CMU gives nothing and before a guess.
const ssdFile = path.join(repo, "apps/site/data/ssd-w1913.txt");
const ssd = existsSync(ssdFile) ? parseCmu(readFileSync(ssdFile, "utf8")) : new Map<string, Phones[]>();
const edition = path.join(repo, config.paths.editions, `w1913-${config.edition.version}`, `w1913-${config.edition.version}.jsonl`);
const byPhones = new Map<string, { phones: Phones; words: Set<string> }>();
for (const line of readFileSync(edition, "utf8").split("\n")) {
  if (!line) continue;
  const e = JSON.parse(line) as { headword: string; pos: string | null; prosody: { stress: string } | null };
  const w = e.headword.toLowerCase();
  if (!/^[a-z']+$/.test(w)) continue;
  // CMU's pronunciation, else the 1913 school dictionary's, else (for a word CMU does not list) the sounds worked out from the spelling (src/g2p.ts): as db-import does.
  const stress = e.prosody?.stress ?? null;
  const phones = spoken(agreeing(cmu.get(w), stress, w) ?? agreeing(ssd.get(w), stress, w) ?? (cmu.has(w) ? null : agreeing(g2p.get(w), stress, w)), w);
  if (!phones) continue;
  const key = phones.join(" ");
  const has = byPhones.get(key) ?? { phones, words: new Set<string>() };
  has.words.add(e.pos ? `${w} (${e.pos})` : w);
  byPhones.set(key, has);
}
let todo = [...byPhones.values()];
if (wanted) todo = todo.filter((p) => [...p.words].some((w) => wanted.includes(w.replace(/ \(.*/, ""))));
else if (sample) { const step = Math.max(1, Math.floor(todo.length / sample)); todo = todo.filter((_, i) => i % step === 0).slice(0, sample); }
// --reverse: work from the end, so a second run can help a first without the two making the same clips (they meet in the middle).
if (process.argv.includes("--reverse")) todo.reverse();
console.log(`${byPhones.size} distinct pronunciations in edition ${config.edition.version}; making ${todo.length} in ${voices.map((v) => v.id).join(", ")}`);

/**
 * Writes the clip beside its final name and renames it when it is whole, so a
 * clip that exists is always complete. ffmpeg has been seen to hang on a clip
 * (12 Dec 2026, after 12,500 clips, for 54 minutes): it gets 60 seconds, then
 * one more try.
 */
function writeMp3(samples: Float32Array, rate: number, file: string) {
  const seconds = samples.length / rate;
  const filters = ["afade=t=in:d=0.012", `afade=t=out:st=${Math.max(0, seconds - 0.03).toFixed(3)}:d=0.03`, "loudnorm=I=-18:TP=-2"];
  mkdirSync(path.dirname(file), { recursive: true });
  const part = `${file}.part`;
  const run = () => spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", "pipe:0", "-af", filters.join(","), "-ac", "1", "-b:a", "64k", "-f", "mp3", part],
    { input: Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength), timeout: 60_000, killSignal: "SIGKILL" });
  let result = run();
  if (result.status !== 0) { console.log(`  ffmpeg did not finish for ${file}; trying once more`); result = run(); }
  if (result.status !== 0 || statSync(part).size === 0) { rmSync(part, { force: true }); throw new Error(`ffmpeg failed for ${file}: ${result.stderr?.toString() ?? result.error}`); }
  renameSync(part, file);
}

/**
 * What follows the sounds, to tell the model the word is over: a full stop.
 * Emma, though, adds a vowel after a final m, n or ng when the stop is there
 * ("sachem-ah", 13 Dec 2026) and not when it is absent; so for her, a word of
 * more than one syllable ending in one of those gets nothing. Not for every
 * word: without the stop her "key" cannot be understood.
 */
function stopFor(voiceId: string, phones: Phones): string {
  const syllables = phones.filter((p) => /\d$/.test(p)).length;
  return voiceId === "emma" && syllables > 1 && ["M", "N", "NG"].includes(phones.at(-1)!) ? "" : ".";
}

const tts = await KokoroTTS.from_pretrained(MODEL, { dtype: "fp32", device: "cpu" });
const started = Date.now();
let made = 0;
let kept = 0;
/** How many clips each repair in shape.ts changed, for the log. */
const repairs: Record<string, number> = {};
const rows: { words: string[]; phones: string; model: string; clips: Record<string, string> }[] = [];
for (const { phones, words } of todo) {
  const model = toModelPhones(phones);
  if (!model) throw new Error(`Not CMU phones: ${phones.join(" ")}`);
  const { input_ids } = tts.tokenizer(model, { truncation: true });
  // One id for each phone, and one at each end: fewer means the model does not know a symbol.
  if (input_ids.dims.at(-1) !== [...model].length + 2) throw new Error(`The model does not know every sound in ${[...words][0]} (${model})`);
  const clips: Record<string, string> = {};
  for (const voice of voices) {
    const rel = clipPath(phones, voice.id);
    clips[voice.id] = rel;
    const file = path.join(outRoot, rel);
    if (existsSync(file)) { kept++; continue; }
    // The model is given a full stop after the sounds, so it knows the word is the whole utterance (shape.ts).
    let rate = 24000;
    const say = async (text: string) => {
      const audio = await tts.generate_from_ids(tts.tokenizer(text, { truncation: true }).input_ids, { voice: voice.model, speed: voice.speed });
      rate = audio.sampling_rate as number;
      return audio.audio as Float32Array;
    };
    const shaped = await shape(say, OVERRIDES[`${voice.id}|${phones.join(" ")}`] ?? model, phones, rate, stopFor(voice.id, phones));
    if (shaped.opening) repairs[`opening ${shaped.opening}`] = (repairs[`opening ${shaped.opening}`] ?? 0) + 1;
    if (shaped.ending) repairs[`ending ${shaped.ending}`] = (repairs[`ending ${shaped.ending}`] ?? 0) + 1;
    writeMp3(shaped.samples, rate, file);
    made++;
    if (made % 500 === 0) console.log(`  ${made} made, ${((Date.now() - started) / made).toFixed(0)} ms each`);
  }
  rows.push({ words: [...words], phones: phones.join(" "), model, clips });
}
console.log(`Repairs: ${Object.entries(repairs).map(([k, n]) => `${k} ${n}`).join(", ") || "none"}`);
console.log(`${made} clips made${made ? ` (${((Date.now() - started) / made).toFixed(0)} ms each)` : ""}, ${kept} already there, in ${outRoot}`);

// A page to listen to what was just made (samples and spot checks; not for the full run).
if (rows.length <= 500) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>W1913 audio: listen</title>
<style>body{font:16px/1.4 system-ui,sans-serif;margin:24px;max-width:1100px}table{border-collapse:collapse;width:100%}td,th{padding:6px 10px;border-bottom:1px solid #ccc;text-align:left;vertical-align:middle}code{font-size:13px;color:#555}button{font:inherit;padding:4px 12px;cursor:pointer}</style>
<h1>W1913 recorded pronunciations: ${rows.length} to listen to</h1><p>Each button plays one voice. The phones are what the model was given.</p>
<table><tr><th>Word</th><th>CMU phones</th>${voices.map((v) => `<th>${esc(v.name)}</th>`).join("")}</tr>
${rows.map((r) => `<tr><td><b>${esc(r.words.join(", "))}</b></td><td><code>${esc(r.phones)}</code></td>${voices.map((v) => `<td><button data-src="${r.clips[v.id]}">Play</button></td>`).join("")}</tr>`).join("\n")}
</table><script>addEventListener("click",e=>{const s=e.target.dataset&&e.target.dataset.src;if(s)new Audio(s).play()})</script>`;
  writeFileSync(path.join(outRoot, "listen.html"), html);
  console.log(`Listening page: ${path.join(outRoot, "listen.html")}`);
}
