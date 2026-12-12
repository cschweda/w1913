// /feed.xml: the word of the day as an Atom feed (v0.18.0), the last 14 days,
// newest first. Each item is the word, its part of speech, its first senses
// and its quotation, as plain escaped HTML, linking to the entry.
import config from "../../../../w1913.config.ts";
import { entryPath } from "../../shared/fold";
import { recentWords, secondsLeftToday } from "../utils/today";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export default defineEventHandler((event) => {
  const now = new Date();
  const s = config.site;
  const words = recentWords(now, 14);
  const entries = words.map((w) => {
    const url = `${s.url}${entryPath(w.slug)}`;
    const html = [
      `<p><b>${esc(w.headword)}</b>${w.pos ? `, <i>${esc(w.pos)}</i>` : ""}</p>`,
      `<ol>${w.senses.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`,
      w.quote ? `<blockquote><p>${esc(w.quote.text)}</p><p>— ${esc(w.quote.author)}</p></blockquote>` : "",
      `<p><a href="${url}">The full entry</a>, from Webster's Revised Unabridged Dictionary (1913).</p>`,
    ].join("");
    return `<entry><title>${esc(w.headword)}</title><link href="${url}"/><id>${s.url}/feed.xml#${w.date}</id><updated>${w.date}T00:00:00Z</updated><content type="html">${esc(html)}</content></entry>`;
  });
  setHeader(event, "content-type", "application/atom+xml; charset=utf-8");
  setHeader(event, "cache-control", `public, max-age=${Math.min(3600, secondsLeftToday(now))}`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${esc(s.name)}: word of the day</title>
<subtitle>A word a day from Webster's Revised Unabridged Dictionary (1913).</subtitle>
<link href="${s.url}/"/>
<link rel="self" href="${s.url}/feed.xml"/>
<id>${s.url}/feed.xml</id>
<updated>${words[0]?.date ?? s.launched}T00:00:00Z</updated>
<author><name>${esc(s.name)}</name></author>
${entries.join("\n")}
</feed>
`;
});
