// A token bucket per client, for the requests that cost the server real
// work (v0.18.0; the red/blue audit of 12 Dec 2026, finding R1). Pure, so it
// is tested without a server; server/middleware/1.guard.ts applies it.
//
// Why here and not only in nginx: the database is read synchronously, so one
// client asking for forty heavy searches at once made every other page wait
// seconds. nginx's limit_req (docs/nginx-site.conf) is the outer wall when it
// is applied; this is the inner one, and it is always on.

export interface Tier { burst: number; perSecond: number }
/** Searches, card decks and share images: a burst of 12, then two a second. Everything else: a burst of 240, then 40 a second. */
export const COSTLY: Tier = { burst: 12, perSecond: 2 };
export const ORDINARY: Tier = { burst: 240, perSecond: 40 };

/** Rule: a request is costly when it searches, deals cards or draws an image. */
export function tierOf(path: string): Tier {
  return /^\/(?:_w\/(?:search|cards)|search|og\/[^/]+\.png)$/.test(path) ? COSTLY : ORDINARY;
}

/** Rule: the client is its IPv4 address, or the /64 of its IPv6 address (one home or one phone has a whole /64). */
export function clientKey(address: string): string {
  const a = address.trim().toLowerCase().replace(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/, "$1");
  if (!a.includes(":")) return a;
  const [head = "", tail = ""] = a.split("::");
  const groups = head.split(":").filter(Boolean);
  if (a.includes("::")) while (groups.length + tail.split(":").filter(Boolean).length < 8) groups.push("0");
  return groups.slice(0, 4).join(":") + "::/64";
}

interface Bucket { tokens: number; at: number }

export class Limiter {
  private buckets = new Map<string, Bucket>();
  constructor(private max = 50000) {}

  /** Takes one token. Returns 0 when allowed, else the whole seconds to wait. */
  take(key: string, tier: Tier, now: number): number {
    const id = `${tier.burst}|${key}`;
    const b = this.buckets.get(id) ?? { tokens: tier.burst, at: now };
    b.tokens = Math.min(tier.burst, b.tokens + ((now - b.at) / 1000) * tier.perSecond);
    b.at = now;
    // Most recently used last, so the oldest can be dropped when the table is full.
    this.buckets.delete(id);
    this.buckets.set(id, b);
    if (this.buckets.size > this.max) this.buckets.delete(this.buckets.keys().next().value!);
    if (b.tokens >= 1) { b.tokens -= 1; return 0; }
    return Math.max(1, Math.ceil((1 - b.tokens) / tier.perSecond));
  }

  get size(): number { return this.buckets.size; }
}
