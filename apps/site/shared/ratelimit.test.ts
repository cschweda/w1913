import { describe, expect, it } from "vitest";
import { COSTLY, Limiter, ORDINARY, clientKey, tierOf } from "./ratelimit";

describe("rate limit", () => {
  it("knows which requests are costly", () => {
    for (const p of ["/_w/search", "/search", "/_w/cards", "/og/sublime.png"]) expect(tierOf(p), p).toBe(COSTLY);
    for (const p of ["/", "/sublime", "/_w/entry/sublime", "/_w/suggest", "/searching", "/ogre", "/healthz"]) expect(tierOf(p), p).toBe(ORDINARY);
  });
  it("allows a burst, then refills at the tier's rate", () => {
    const l = new Limiter();
    for (let i = 0; i < COSTLY.burst; i++) expect(l.take("1.2.3.4", COSTLY, 0)).toBe(0);
    expect(l.take("1.2.3.4", COSTLY, 0)).toBe(1);
    expect(l.take("1.2.3.4", COSTLY, 400)).toBe(1);
    expect(l.take("1.2.3.4", COSTLY, 1000)).toBe(0);
    // Another client, and the same client's ordinary requests, are not affected.
    expect(l.take("5.6.7.8", COSTLY, 1000)).toBe(0);
    expect(l.take("1.2.3.4", ORDINARY, 1000)).toBe(0);
  });
  it("never grows past its size", () => {
    const l = new Limiter(100);
    for (let i = 0; i < 1000; i++) l.take(`10.0.${i >> 8}.${i & 255}`, COSTLY, i);
    expect(l.size).toBe(100);
  });
  it("counts an IPv6 /64 as one client and unwraps mapped IPv4", () => {
    expect(clientKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe(clientKey("2001:db8:1:2::1"));
    expect(clientKey("2001:db8:1:2::1")).not.toBe(clientKey("2001:db8:1:3::1"));
    expect(clientKey("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(clientKey("::1")).toBe(clientKey("::1"));
  });
});
