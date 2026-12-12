// Review (shared/review.ts): the spaced-repetition schedule, in localStorage,
// never sent anywhere. Shared state, so the cards page and /saved agree.
import { dayOf, dueOn, mergeReview, rate as rateItem, readReview, type ReviewItem } from "../../shared/review.ts";

export type { ReviewItem };
const KEY = "w1913-review";

function read(): ReviewItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? readReview(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}
function write(items: ReviewItem[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function useReview() {
  const items = useState<ReviewItem[]>("review", () => []);
  const ready = useState("review-ready", () => false);
  onMounted(() => {
    if (ready.value) return;
    items.value = read();
    ready.value = true;
    window.addEventListener("storage", (e) => { if (e.key === KEY) items.value = read(); });
  });
  const due = computed(() => dueOn(items.value, dayOf(new Date())));
  return {
    items,
    ready,
    due,
    /** Rates a word; returns the days until it returns, or null when it is not in review. */
    rate(slug: string, headword: string, knew: boolean): number | null {
      const r = rateItem(items.value, slug, headword, knew, dayOf(new Date()));
      items.value = r.items;
      write(items.value);
      return r.days;
    },
    merge(incoming: ReviewItem[]) {
      items.value = mergeReview(items.value, incoming);
      write(items.value);
    },
    remove(slug: string) {
      items.value = items.value.filter((r) => r.slug !== slug);
      write(items.value);
    },
    clear() {
      items.value = [];
      write([]);
    },
  };
}
