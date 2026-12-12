// Every server-rendered page: a validator, so a browser or nginx that already
// holds the page gets a short 304 instead of the HTML again, and no
// "x-powered-by" (it only tells strangers what to probe). The page's
// cache-control comes from nuxt.config.ts (routeRules).
//
// It also finishes the Content-Security-Policy (red/blue audit, 12 Dec 2026,
// finding C1). nuxt.config.ts allows scripts from this origin only. A page
// carries a few inline scripts of Nuxt's own (the theme before first paint,
// the runtime config, the import map), so each page's policy names exactly
// those, by SHA-256: an injected inline script has no hash and does not run.
// Until this, the policy said 'unsafe-inline', which allowed any.
import { createHash } from "node:crypto";

const INLINE = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
/** Rule: an inline script is one the browser would run or use: no type, a JavaScript type, a module, or an import map. Data blocks (JSON, ld+json) are not. */
const RUNS = (attrs: string) => {
  const type = /\btype="([^"]*)"/.exec(attrs)?.[1]?.toLowerCase();
  return !type || type === "module" || type === "importmap" || type === "text/javascript";
};
export function inlineScriptHashes(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(INLINE)) if (RUNS(m[1]!)) out.add(`'sha256-${createHash("sha256").update(m[2]!).digest("base64")}'`);
  return [...out];
}

export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook("render:response", (response, { event }) => {
    if (response.headers) delete response.headers["x-powered-by"];
    const csp = getResponseHeader(event, "content-security-policy");
    if (typeof csp === "string" && typeof response.body === "string") {
      const hashes = inlineScriptHashes(response.body);
      if (hashes.length) setResponseHeader(event, "content-security-policy", csp.replace("script-src 'self'", `script-src 'self' ${hashes.join(" ")}`));
    }
    if (response.statusCode !== 200 || typeof response.body !== "string") return;
    const etag = `W/"${createHash("sha1").update(response.body).digest("base64url")}"`;
    response.headers = { ...response.headers, etag };
    const seen = getRequestHeader(event, "if-none-match");
    if (seen && seen.split(/\s*,\s*/).includes(etag)) {
      response.statusCode = 304;
      response.body = "";
    }
  });
});
