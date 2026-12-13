// One page's worth of entries (all homographs of a slug) plus its neighbors.
import config from "../../../../../../w1913.config.ts";
import { didYouMean, lookupWord, phraseOf } from "../../../utils/lookup";
import { rhymeGroups } from "../../../../shared/search";

interface Row {
  id: string; anchor: string; headword: string; headword_marked: string | null; pos: string | null;
  pos_title: string | null; sounds: string | null; sounds_guess: number; clip: string | null; sense_count: number; meta_html: string; body_html: string;
}

export default defineEventHandler((event) => {
  const slug = getRouterParam(event, "slug") ?? "";
  const db = useDb();
  const page = db.prepare("SELECT slug, headword, rank FROM pages WHERE slug = ?").get(slug) as { slug: string; headword: string; rank: number } | undefined;
  if (!page) {
    // Inflected lookup (DESIGN.md §4): /walked, /went and /goeth lead to their entries.
    // A phrase defined inside an entry (data 0.7): /bill-of-fare leads to it under bill.
    const phrase = slug.includes("-") ? phraseOf(slug.replace(/-/g, " ")) : null;
    if (phrase && phrase.slug !== slug) return { formOf: phrase.slug, anchor: phrase.anchor, phrase: phrase.phrase };
    const found = lookupWord(slug.replace(/-/g, " "));
    if (found && found.slug !== slug) return { formOf: found.slug };
    throw createError({ statusCode: 404, statusMessage: "Not in this dictionary", data: { word: slug, suggestions: didYouMean(slug.replace(/-/g, " ")) } });
  }
  const entries = db
    .prepare("SELECT id, anchor, headword, headword_marked, pos, pos_title, sounds, sounds_guess, clip, sense_count, meta_html, body_html FROM entries WHERE slug = ? ORDER BY ord")
    .all(slug) as Row[];
  // Neighbors (DESIGN.md §4): pages before and after in edition order; homographs count once.
  const n = config.features.neighbors;
  const near = db
    .prepare("SELECT slug, headword, rank FROM pages WHERE rank BETWEEN ? AND ? ORDER BY rank")
    .all(page.rank - n, page.rank + n) as { slug: string; headword: string; rank: number }[];
  // Words that point here: pages whose entries cross-refer to this one, in edition order.
  const backlinks = db
    .prepare("SELECT from_slug AS slug, from_headword AS headword FROM backlinks WHERE slug = ? ORDER BY from_ord")
    .all(slug) as { slug: string; headword: string }[];
  // Synonyms (data 0.3): the pages whose Syn. lists name this word, and the
  // essays printed elsewhere that compare it.
  const listedUnder = db
    .prepare("SELECT from_slug AS slug, from_headword AS headword FROM syn_listed WHERE slug = ? ORDER BY from_ord")
    .all(slug) as { slug: string; headword: string }[];
  const essaysElsewhere = db
    .prepare(
      `SELECT e.id, e.from_slug AS slug, e.from_headword AS headword, e.from_anchor AS anchor, e.html
       FROM essay_pages p JOIN essays e ON e.id = p.essay_id
       WHERE p.slug = ? AND e.from_slug != ? ORDER BY e.from_ord`,
    )
    .all(slug, slug) as { id: number; slug: string; headword: string; anchor: string; html: string }[];
  setHeader(event, "cache-control", `public, max-age=${config.cache.entrySeconds}`);
  // Labels here (DESIGN.md §4a modules; data 0.4): every label on the page's senses.
  const labels = db.prepare("SELECT l.code, l.name FROM page_labels pl JOIN labels l ON l.code = pl.code WHERE pl.slug = ? ORDER BY l.kind DESC, l.pages DESC").all(slug) as { code: string; name: string }[];
  // Origins (v0.18.0): the first language each entry's etymology names.
  const origins = db.prepare("SELECT o.code, o.name FROM page_origins po JOIN origins o ON o.code = po.code WHERE po.slug = ? ORDER BY o.pages DESC").all(slug) as { code: string; name: string }[];
  return {
    labels,
    origins,
    // Rhymes (v0.17.0): by sound where CMU has the word, else by spelling (shared/rhymes.ts).
    rhymes: rhymeGroups(db, slug),
    slug: page.slug,
    headword: page.headword,
    entries,
    neighbors: near.map((n) => ({ slug: n.slug, headword: n.headword, current: n.rank === page.rank })),
    backlinks,
    listedUnder,
    essaysElsewhere,
  };
});
