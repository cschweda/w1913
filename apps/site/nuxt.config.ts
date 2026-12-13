// W1913 site (DESIGN.md §3, §4a). SSR on the droplet under PM2.
// Settings come from w1913.config.ts at the repository root; change them there.
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import config from "../../w1913.config.ts";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
// The one W1913 version (root package.json); see CHANGELOG.md "How versions work".
const version = (JSON.parse(readFileSync(resolve(repoRoot, "package.json"), "utf8")) as { version: string }).version;
const t = config.theme;
const tokens = (v: Record<string, string>) => Object.entries(v).map(([k, c]) => `--${k}:${c}`).join(";");
// The colour tokens, generated from w1913.config.ts: light on :root, dark on .dark.
const themeCss = `:root{${tokens(t.light)}}.dark{${tokens(t.dark)}}`;

// Security headers, sent by the site itself so they are in the repository and
// travel with every release (nginx adds X-Frame-Options, nosniff and
// Referrer-Policy; docs/nginx-site.conf). Production builds only: in
// development they would break Vite's hot reload, and an HSTS answer from an
// HTTPS dev server would pin every other project on localhost to HTTPS.
//   - HSTS is not here: server/middleware/2.hsts.ts sends it (two years,
//     no includeSubDomains, no preload) only for the site's own hostname.
//   - CSP: everything from this origin, with two named exceptions: the
//     recordings on audio.w1913.com, and Plausible (v0.22.0), whose script
//     comes from plausible.io and which sends its page counts there.
//     Scripts: this origin's files, Plausible's, plus the inline scripts Nuxt
//     itself writes into a page (theme, runtime config, import map), which
//     server/plugins/response.ts names by SHA-256 page by page; any other
//     inline script is refused. Styles may be inline (style attributes).
//     What the policy stops is any script, frame, form target or connection
//     to somewhere else, and any injected inline script.
const production = process.env.NODE_ENV === "production";
const securityHeaders: Record<string, string> = production
  ? {
      "content-security-policy":
        "default-src 'self'; script-src 'self' https://plausible.io; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self' blob: https://audio.w1913.com; connect-src 'self' https://audio.w1913.com https://plausible.io; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
      "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    }
  : {};

// Plausible counts visits (v0.22.0): no cookies, nothing kept in the browser.
// Production builds only. The page address is sent without its query string,
// so a search, and above all a description typed into "by meaning", never
// leaves the site (the About page promises that); the path, which for an
// entry is the word, is sent.
const plausible = production
  ? [
      { src: "https://plausible.io/js/pa-G-ev62a3FmMBV5ihyinVl.js", async: true },
      {
        key: "plausible-init",
        innerHTML:
          "window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};" +
          "plausible.init({transformRequest:function(p){if(p&&typeof p.u==='string')p.u=p.u.split('?')[0];return p}})",
      },
    ]
  : [];

export default defineNuxtConfig({
  compatibilityDate: "2026-11-01",
  modules: ["@nuxt/ui"],
  css: ["~/assets/css/main.css"],
  devtools: { enabled: false },
  // Inter is self-hosted from public/fonts; the site never calls a font host.
  ui: { fonts: false },
  colorMode: { preference: t.default, fallback: t.default, storageKey: "w1913-theme" },
  // Icons come from the installed collection, served by this server; never
  // from the public Iconify API.
  icon: { serverBundle: { collections: ["lucide"] }, fallbackToApi: false },
  runtimeConfig: {
    // W1913_DB_PATH overrides this at runtime (rebuild.sh, dev.sh).
    dbPath: resolve(repoRoot, config.paths.devDatabase),
    // Search by meaning: the packs tools/search makes, one folder per edition
    // (server/utils/meaning.ts). On the server, cache/ is shared by every release.
    searchDir: resolve(repoRoot, "cache/search/pack"),
    // buildDate: when this release was built (dateModified in the structured data).
    public: { version, buildDate: new Date().toISOString().slice(0, 10) },
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      title: config.site.title,
      meta: [
        { name: "description", content: config.site.description },
        { name: "author", content: config.site.author.name },
        { property: "og:image", content: `${config.site.url}/og-image.png` },
        { property: "og:site_name", content: config.site.name },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      link: [
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "preload", as: "font", href: "/fonts/InterVariable-4.1-latin.woff2", type: "font/woff2", crossorigin: "" },
        { rel: "search", type: "application/opensearchdescription+xml", href: "/opensearch.xml", title: config.site.name },
      ],
      style: [{ key: "w1913-tokens", innerHTML: themeCss }],
      script: plausible,
    },
  },
  // The built JavaScript, CSS and public files are compressed once at build
  // time, with Brotli as well as gzip, and served that way to browsers that
  // ask. (Pages are compressed by nginx as they are rendered.)
  nitro: { preset: "node-server", compressPublicAssets: { gzip: true, brotli: true } },
  // Every page: the security headers above, and a short public cache life
  // (cache.entrySeconds), since a page is the same for every visitor: saved
  // words, lists and the theme live in the browser. A route that sets its own
  // cache-control (the /_w/ lookups, /healthz) keeps it; Nuxt's own rule for
  // /_nuxt/ (a year, immutable) is more specific and wins there.
  // Browser caching for files in public/. Fonts carry their version in the
  // file name, so they can be kept for a year; the rest for a day.
  routeRules: {
    "/**": { headers: { "cache-control": `public, max-age=${config.cache.entrySeconds}`, ...securityHeaders } },
    "/apple-touch-icon.png": { headers: { "cache-control": "public, max-age=86400" } },
    "/icon-192.png": { headers: { "cache-control": "public, max-age=86400" } },
    "/icon-512.png": { headers: { "cache-control": "public, max-age=86400" } },
    "/manifest.webmanifest": { headers: { "cache-control": "public, max-age=86400" } },
    // The service worker (public/sw.js; only visitors who ask to keep the
    // dictionary offline have one): always revalidated, so a fix reaches them.
    "/sw.js": { headers: { "cache-control": "no-cache" } },
    // The application shell the service worker shows when a page cannot be
    // fetched: the app with no page rendered into it (useOffline.ts).
    "/w/shell": { ssr: false, headers: { "cache-control": "no-cache", "x-robots-tag": "noindex" } },
    "/fonts/**": { headers: { "cache-control": "public, max-age=31536000, immutable" } },
    "/favicon.svg": { headers: { "cache-control": "public, max-age=86400" } },
    "/og-image.png": { headers: { "cache-control": "public, max-age=86400" } },
    "/opensearch.xml": { headers: { "cache-control": "public, max-age=86400" } },
    "/robots.txt": { headers: { "cache-control": "public, max-age=86400" } },
  },
  devServer: { port: config.server.devPort },
  typescript: { strict: true },
  hooks: {
    // Browser bundle: libraries in their own chunks (Vue; Nuxt UI and reka-ui;
    // the rest), so a release that changes only the site's code leaves them
    // cached, and no chunk passes 500 kB. Client build only.
    "vite:extendConfig"(viteConfig, { isClient }) {
      if (!isClient) return;
      const vc = viteConfig as { build?: Record<string, unknown> };
      const build = (vc.build ??= {});
      build.rolldownOptions = {
        ...(build.rolldownOptions as object),
        output: {
          codeSplitting: {
            groups: [
              { name: "vue", test: /node_modules[\\/](?:@vue|vue|vue-router)[\\/]/, priority: 30 },
              { name: "ui", test: /node_modules[\\/](?:reka-ui|@nuxt[\\/]ui|@floating-ui|@internationalized|@tanstack|tailwind-variants|@vueuse)[\\/]/, priority: 20 },
              { name: "vendor", test: /node_modules[\\/]/, priority: 10 },
            ],
          },
        },
      };
    },
    // PM2 shows the version in the server's package.json, which Nitro writes
    // as 0.0.0; give it the W1913 version.
    "nitro:init"(nitro) {
      nitro.hooks.hook("compiled", () => {
        const file = resolve(nitro.options.output.serverDir, "package.json");
        if (!existsSync(file)) return;
        const pkg = JSON.parse(readFileSync(file, "utf8")) as { version?: string };
        pkg.version = version;
        writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
      });
    },
  },
});
