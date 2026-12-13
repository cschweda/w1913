// Goals for Plausible (v0.22.0): the four things a visitor does that do not
// change the page address, so the page counts cannot show them. A goal is a
// name and a few fixed words about it, never anything the visitor typed.
// Where Plausible's script is absent (development, a blocker, no network)
// this does nothing.
//   Search                kind: word | meaning | defs | like | rhyme | pattern | quotes
//   Search: no results    kind: as above
//   Say it                voice: heart | bella | emma | device;  source: cmu | guess | device
//   Save on this device
//   404                   a page that is not there (error.vue); its address, as with any page, is the word asked for
export type Goal = "Search" | "Search: no results" | "Say it" | "Save on this device" | "404";

export function track(goal: Goal, props?: Record<string, string>): void {
  if (!import.meta.client) return;
  try {
    (window as unknown as { plausible?: (name: string, options?: { props: Record<string, string> }) => void }).plausible?.(goal, props ? { props } : undefined);
  } catch {
    // Counting must never break the page.
  }
}
