// The period check's word list (DESIGN.md §4): every headword, variant and
// listed inflection, folded, one per line, without prefixes and suffixes.
// Built once per process, gzipped once, cached long-term by the browser
// (the URL carries the edition version, so a new edition is a new URL).
import { gzipSync } from "node:zlib";
import config from "../../../../../w1913.config.ts";

type List = { text: string; gz: Buffer };
const cached: { all?: List; dated?: List } = {};

/**
 * ?set=dated (v0.18.0): only the words the dictionary itself marks obsolete
 * or archaic in every sense (pages.dated; scripts/db-import.ts), each line
 * "fold<TAB>obs" or "fold<TAB>archaic". The period check shows these apart.
 */
export default defineEventHandler((event) => {
  const set = getQuery(event).set === "dated" ? "dated" : "all";
  if (!cached[set]) {
    const text = set === "dated"
      ? (useDb().prepare("SELECT DISTINCT f.fold, p.dated FROM forms f JOIN pages p ON p.slug = f.slug WHERE p.dated IS NOT NULL AND f.form NOT LIKE '%-' AND f.form NOT LIKE '-%' ORDER BY f.fold").all() as { fold: string; dated: string }[]).map((r) => `${r.fold}\t${r.dated}`).join("\n")
      : (useDb().prepare("SELECT DISTINCT fold FROM forms WHERE form NOT LIKE '%-' AND form NOT LIKE '-%' ORDER BY fold").all() as { fold: string }[]).map((r) => r.fold).join("\n");
    cached[set] = { text, gz: gzipSync(text, { level: 9 }) };
  }
  const list = cached[set]!;
  setHeader(event, "content-type", "text/plain; charset=utf-8");
  setHeader(event, "cache-control", getQuery(event).v === config.edition.version ? "public, max-age=31536000, immutable" : "no-cache");
  setHeader(event, "vary", "accept-encoding");
  if (/\bgzip\b/.test(getHeader(event, "accept-encoding") ?? "")) {
    setHeader(event, "content-encoding", "gzip");
    return list.gz;
  }
  return list.text;
});
