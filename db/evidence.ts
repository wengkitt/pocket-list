import type { opinions } from "./schema";
import { isRecent, reviewWindow } from "./freshness";
type Review = typeof opinions.$inferSelect;

// Count at most one stance per handle, even if they post several replies.
// Public accounts are a proxy for independent contributors, not proof.
export function evidence(rows: Review[], dates = reviewWindow()) {
  const threads = new Set<string>();
  const authors = new Map<string, number>();
  const seen = new Set<string>();
  for (const r of [...rows].sort((a, b) => b.posted.localeCompare(a.posted))) {
    if (!isRecent(r.posted, dates)) continue;
    const handle = r.url.match(
      /^https:\/\/(?:www\.)?threads\.(?:net|com)\/@([\w.]+)\/post\/([\w-]+)\/?$/,
    );
    if (!handle || seen.has(handle[2])) continue;
    seen.add(handle[2]);
    const name = handle[1].toLowerCase();
    const parent = r.discussion?.match(/\/post\/([\w-]+)\/?$/)?.[1];
    if (parent) threads.add(parent);
    if (!authors.has(name))
      authors.set(
        name,
        r.verdict === "positive" ? 1 : r.verdict === "negative" ? -1 : 0,
      );
  }
  const count = authors.size;
  const qualified = count >= 3 && threads.size >= 2;
  const votes = [...authors.values()];
  const positive = votes.filter((v) => v === 1).length;
  const negative = votes.filter((v) => v === -1).length;
  // Two neutral prior observations temper small samples.
  const score = (positive - negative) / (count + 2);
  return {
    count,
    discussions: threads.size,
    positive,
    negative,
    qualified,
    score,
    label: !qualified
      ? "Pending"
      : count < 6
        ? "Emerging"
        : count < 15
          ? "Established"
          : "Frequently discussed",
  };
}

import type { Place } from "./places";
export function rankedGuide<T extends Place>(
  places: T[],
  reviews: Review[],
  dates = reviewWindow(),
) {
  const recent = reviews.filter((r) => isRecent(r.posted, dates));
  const ranked = places
    .map((p) => ({
      ...p,
      stats: evidence(
        recent.filter((r) => r.restaurantId === p.id),
        dates,
      ),
    }))
    .filter((p) => p.stats.qualified)
    .sort(
      (a, b) =>
        Number(b.stats.qualified) - Number(a.stats.qualified) ||
        (a.stats.qualified
          ? b.stats.score - a.stats.score || b.stats.count - a.stats.count
          : 0),
    );
  const visible = new Set(ranked.map((p) => p.id));
  return {
    places: ranked,
    feedback: recent.filter((r) => visible.has(r.restaurantId)),
  };
}
