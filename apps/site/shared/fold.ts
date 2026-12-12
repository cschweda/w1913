import config from "../../../w1913.config.ts";

// Folding and slugs come from packages/lookup (npm: w1913) (the same rules as the edition),
// so the site, the edition and programs using the lookup build agree.

export { foldForCompare, slugify } from "../../../packages/lookup/src/fold.ts";

/** Route words served by the site itself; an entry with one of these slugs lives at /w/<slug> (w1913.config.ts, DESIGN.md §3). */
export const RESERVED: ReadonlySet<string> = new Set(config.reservedWords);

export function entryPath(slug: string): string {
  return RESERVED.has(slug) ? `/w/${slug}` : `/${slug}`;
}

/**
 * Rule: an address that ends in a file extension names a file, not a word.
 * No headword ends this way (abbreviations end in a full stop: "etc.").
 */
export const FILE_LIKE = /\.(?:png|jpe?g|gif|ico|svg|webp|avif|xml|txt|json|webmanifest|js|mjs|css|map|php|aspx?|jsp|cgi|html?|env|ya?ml|sql|zip|gz|bak|woff2?)$/i;
