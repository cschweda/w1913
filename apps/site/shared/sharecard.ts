// The share image for a word (v0.18.0): the SVG that server/utils/sharecard.ts
// turns into the 1200 × 630 PNG at /og/<slug>.png. Pure text in, SVG text
// out, so it is tested without a renderer. The layout follows
// public/og-image.png (DESIGN.md §5, "Grid"): black ground, hairlines, one
// red accent, a very large headword, the definition beneath.

const W = 1200;
const H = 630;
const LEFT = 72;
const INNER = W - 2 * LEFT;

/**
 * Rule: a glyph's width in Inter is estimated from its class, in ems:
 * narrow letters and marks 0.31, capitals and digits 0.68 (M and W 0.9),
 * m and w 0.86, a space 0.28, anything else 0.57; bold is 6% wider. The
 * estimate errs wide, so text sized by it fits.
 */
export function textWidth(s: string, size: number, bold = false): number {
  let em = 0;
  for (const ch of s) {
    if (ch === " ") em += 0.28;
    else if (/[iljtfrI.,;:'’!|()[\]-]/.test(ch)) em += 0.34;
    else if (/[MW]/.test(ch)) em += 0.9;
    else if (/[mw]/.test(ch)) em += 0.86;
    else if (/[A-Z0-9ÆŒ—]/.test(ch)) em += 0.68;
    else em += 0.57;
  }
  return em * size * (bold ? 1.06 : 1);
}

/** Rule: words fill a line until the next would pass `max`; after `lines` lines the rest is dropped and the last line ends in an ellipsis. */
export function wrap(text: string, size: number, max: number, lines: number): string[] {
  const out: string[] = [];
  let cur = "";
  const words = text.split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i]!;
    if (textWidth(next, size) <= max || !cur) { cur = next; continue; }
    if (out.length === lines - 1) {
      while (cur && textWidth(`${cur}…`, size) > max) cur = cur.slice(0, cur.lastIndexOf(" "));
      out.push(`${cur.replace(/[\s,;:—-]+$/, "")}…`);
      return out;
    }
    out.push(cur);
    cur = words[i]!;
  }
  if (cur) out.push(cur);
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface ShareCard { headword: string; pos: string | null; definition: string; site: string }
/** The width of the headword in px at a size, in bold with the card's letter-spacing. The server measures it with the renderer; the estimate is the fallback. */
export type MeasureHead = (text: string, size: number) => number;
export const HEAD_SPACING = -0.035;
const estimateHead: MeasureHead = (text, size) => textWidth(text, size, true) + HEAD_SPACING * size * [...text].length;

/**
 * Rule: the headword is set as large as fits the width on one line, between
 * 64 and 190 px; the part of speech sits after it in grey when there is
 * room, else it is left out; the definition takes up to three lines.
 */
export function shareCardSvg(c: ShareCard, measure: MeasureHead = estimateHead): string {
  const head = c.headword.trim() || "w1913";
  const size = Math.max(64, Math.min(190, Math.floor((190 * INNER) / measure(head, 190))));
  // Even at the smallest size a very long headword may pass the edge; then it is squeezed to the width.
  const headW = (measure(head, 190) * size) / 190;
  const squeeze = headW > INNER ? ` textLength="${INNER}" lengthAdjust="spacingAndGlyphs"` : "";
  const posSize = Math.round(Math.max(30, size * 0.26));
  const pos = c.pos && headW + size * 0.16 + textWidth(c.pos, posSize) <= INNER ? c.pos : null;
  const baseline = 150 + size * 0.86;
  const def = wrap(c.definition.replace(/\s+/g, " ").trim(), 38, INNER - 40, 3);
  const defTop = Math.max(baseline + 96, 420);
  const label = (x: number, y: number, t: string, anchor = "start") =>
    `<text x="${x}" y="${y}" font-size="15" letter-spacing="1.6" fill="#9a9a96" text-anchor="${anchor}">${esc(t)}</text>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter">`,
    `<rect width="${W}" height="${H}" fill="#0a0a0a"/>`,
    label(LEFT, 70, "WEBSTER’S REVISED UNABRIDGED DICTIONARY, 1913"),
    label(W - LEFT, 70, c.site.toUpperCase(), "end"),
    `<rect x="${LEFT}" y="92" width="${INNER}" height="1" fill="#2c2c2a"/>`,
    `<text x="${LEFT - (squeeze ? 0 : size * 0.04)}" y="${baseline}" font-size="${size}" font-weight="700" letter-spacing="${(HEAD_SPACING * size).toFixed(1)}" fill="#f4f4f1"${squeeze}>${esc(head)}</text>`,
    pos ? `<text x="${(LEFT + headW + size * 0.16).toFixed(0)}" y="${baseline}" font-size="${posSize}" fill="#9a9a96">${esc(pos)}</text>` : "",
    `<rect x="${LEFT}" y="${defTop - 62}" width="${INNER}" height="1" fill="#2c2c2a"/>`,
    ...def.map((l, i) => `<text x="${LEFT}" y="${defTop + i * 50}" font-size="38" fill="#f4f4f1">${esc(l)}</text>`),
    `<rect x="${LEFT}" y="${H - 56}" width="14" height="14" fill="#ff3b30"/>`,
    "</svg>",
  ].join("");
}
