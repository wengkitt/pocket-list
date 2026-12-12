import { inResearchWindow } from "../db/freshness";
export function validDiscussion(
  url: string,
  discussion: string | undefined,
  date: string | undefined,
  posted: string,
) {
  return (
    discussion === url ||
    (!!discussion &&
      validLink(discussion) &&
      typeof date === "string" &&
      inResearchWindow(date, {
        first: posted.slice(0, 7) + "-01",
        last: posted,
      }))
  );
}
export function validLink(s: string) {
  return /^https:\/\/(?:www\.)?threads\.(?:net|com)\/@[\w.]+\/post\/[\w-]+\/?$/.test(
    s,
  );
}
export type Candidate = {
  id: string;
  restaurantId: string;
  url: string;
  discussion?: string;
  discussionPosted?: string;
  posted: string;
  approved: boolean;
  flagged: boolean;
  ambiguous: boolean;
  verdict: string;
  summary: string;
};
export function reviewed(
  batch: { source: string; entries: Candidate[] },
  catalogue: { id: string }[] = [],
) {
  if (batch.source !== "threads")
    throw Error("Only live batches can be published");
  return batch.entries
    .filter((x) => x.approved === true)
    .map((x) => {
      const { id, restaurantId, url, posted, verdict, summary } = x;
      if (
        x.flagged !== false ||
        x.ambiguous !== false ||
        !catalogue.some((p) => p.id === restaurantId) ||
        !validDiscussion(url, x.discussion, x.discussionPosted, posted) ||
        !id.startsWith(restaurantId + ":") ||
        !/^\d+$/.test(id.split(":")[1]) ||
        !validLink(url) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(posted) ||
        !["positive", "negative", "mixed", "comparison"].includes(verdict) ||
        typeof summary !== "string" ||
        !summary.trim() ||
        summary.length > 220
      )
        throw Error("Invalid or flagged approval. Check the review file.");
      return {
        id,
        restaurantId,
        url,
        posted,
        verdict,
        discussion: x.discussion ?? null,
        summary: summary.trim(),
      };
    });
}
