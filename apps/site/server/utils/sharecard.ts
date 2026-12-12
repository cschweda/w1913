// Share images (v0.18.0): /og/<slug>.png, a 1200 × 630 card with the word and
// its first definition (shared/sharecard.ts draws it; resvg turns the SVG
// into a PNG, with Inter from public/fonts). Rendered on first request and
// kept in memory, most recently used first, up to `KEEP` images. If the
// renderer or the fonts cannot be loaded the caller falls back to the
// site's own image, so a missing binary never breaks a page.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { HEAD_SPACING, shareCardSvg, type ShareCard } from "../../shared/sharecard";

const KEEP = 300;
const cache = new Map<string, Buffer>();

let fonts: string[] | null | undefined;
/** The Inter TTF files, wherever this process keeps the site's public folder (built output, or the source tree in development). */
function fontFiles(): string[] | null {
  if (fonts !== undefined) return fonts;
  const dirs = [
    join(dirname(process.argv[1] ?? ""), "../public/fonts"),
    join(process.cwd(), ".output/public/fonts"),
    join(process.cwd(), "public/fonts"),
    join(process.cwd(), "apps/site/public/fonts"),
    join(process.cwd(), "apps/site/.output/public/fonts"),
  ];
  const dir = dirs.find((d) => existsSync(join(d, "Inter-Regular.ttf")) && existsSync(join(d, "Inter-Bold.ttf")));
  fonts = dir ? [join(dir, "Inter-Regular.ttf"), join(dir, "Inter-Bold.ttf")] : null;
  return fonts;
}

/** The PNG for a card, or null when it cannot be rendered here. */
export async function shareCardPng(key: string, card: ShareCard): Promise<Buffer | null> {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const files = fontFiles();
  if (!files) return null;
  try {
    const { Resvg } = await import("@resvg/resvg-js");
    const opts = { font: { fontFiles: files, loadSystemFonts: false, defaultFontFamily: "Inter" } };
    // The headword's real width, from the renderer: the same text alone, measured by its bounding box.
    const measure = (text: string, size: number) => {
      const t = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="8000" height="400" font-family="Inter"><text x="100" y="300" font-size="${size}" font-weight="700" letter-spacing="${(HEAD_SPACING * size).toFixed(1)}">${t}</text></svg>`;
      return new Resvg(svg, opts).getBBox()?.width ?? size * [...text].length * 0.6;
    };
    const png = Buffer.from(new Resvg(shareCardSvg(card, measure), opts).render().asPng());
    cache.set(key, png);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value!);
    return png;
  } catch (err) {
    console.error("[sharecard]", (err as Error).message);
    return null;
  }
}
