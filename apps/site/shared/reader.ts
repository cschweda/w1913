// Reading the dictionary (v0.18.1): the book opened at a place, a "page" of
// consecutive headwords in dictionary order, as on a printed page. Kept
// free of Nuxt so tests can run it against the database.
import type Database from "better-sqlite3";

/** How many headwords one opening shows. */
export const SPREAD = 8;

export interface ReaderEntry {
  id: string; anchor: string; headword: string; headword_marked: string | null; pos: string | null; pos_title: string | null;
  meta_html: string; body_html: string;
  /** "sounds like" (modern American, CMU) and the recording made from it, where the word has them (v0.21.2). */
  sounds: string | null; clip: string | null;
  /** 1 when the sounds are worked out from the spelling, not CMU's (v0.22.0). */
  sounds_guess: number;
}
export interface ReaderWord { slug: string; headword: string; entries: ReaderEntry[] }
export interface Opening {
  /** The headwords on this page, in dictionary order, each with its entries (homographs together). */
  words: ReaderWord[];
  /** Where the page before and the page after start; null at either end of the book. */
  prev: string | null;
  next: string | null;
  /** This page's place, from 0 to 1, for "about a third of the way through". */
  place: number;
}

/**
 * Rule: the page opened at a headword is that headword and the SPREAD - 1
 * after it in dictionary order. "Turn the page" starts at the next headword
 * after those; "back a page" starts SPREAD headwords earlier (or at the
 * first headword). Null when the slug is not a page.
 */
export function openAt(db: Database.Database, slug: string): Opening | null {
  const at = db.prepare("SELECT rank FROM pages WHERE slug = ?").get(slug) as { rank: number } | undefined;
  if (!at) return null;
  const pages = db.prepare("SELECT slug, headword, rank FROM pages WHERE rank >= ? ORDER BY rank LIMIT ?").all(at.rank, SPREAD + 1) as { slug: string; headword: string; rank: number }[];
  const shown = pages.slice(0, SPREAD);
  const entries = db.prepare("SELECT id, anchor, headword, headword_marked, pos, pos_title, meta_html, body_html, sounds, sounds_guess, clip FROM entries WHERE slug = ? ORDER BY ord");
  const before = db.prepare("SELECT slug FROM pages WHERE rank < ? ORDER BY rank DESC LIMIT 1 OFFSET ?");
  const prev = (before.get(at.rank, SPREAD - 1) ?? db.prepare("SELECT slug FROM pages WHERE rank < ? ORDER BY rank LIMIT 1").get(at.rank)) as { slug: string } | undefined;
  const last = (db.prepare("SELECT max(rank) AS n FROM pages").get() as { n: number }).n;
  return {
    words: shown.map((p) => ({ slug: p.slug, headword: p.headword, entries: entries.all(p.slug) as ReaderEntry[] })),
    prev: prev?.slug ?? null,
    next: pages[SPREAD]?.slug ?? null,
    place: last ? at.rank / last : 0,
  };
}

/** A headword anywhere in the book, every headword equally likely: opening it at random. */
export function anywhere(db: Database.Database): string | null {
  return (db.prepare("SELECT slug FROM pages ORDER BY random() LIMIT 1").get() as { slug: string } | undefined)?.slug ?? null;
}
