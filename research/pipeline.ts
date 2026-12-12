import { researchWindow, reviewWindow } from "../db/freshness";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { places } from "../db/places";

export type Post = {
  id: string;
  text: string;
  permalink: string;
  timestamp: string;
};
export const queries = [
  "香港美食推薦",
  "香港美食踩雷",
  "香港必吃",
  "Hong Kong food recommendations",
  "Hong Kong overrated restaurants",
];
export async function search(token: string, request = fetch) {
  if (!token) throw Error("Set THREADS_ACCESS_TOKEN in .env.local");
  const posts: Post[] = [];
  const dates = researchWindow();
  for (const q of queries) {
    const url = new URL("https://graph.threads.com/v1.0/keyword_search");
    url.search = new URLSearchParams({
      q,
      search_type: "RECENT",
      since: String(Date.parse(dates.first + "T00:00:00+08:00") / 1000),
      until: String(Date.parse(dates.last + "T23:59:59+08:00") / 1000),
      limit: "25",
      fields: "id,text,permalink,timestamp",
    }).toString();
    const res = await request(url, {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok)
      throw Error(
        "Threads search stopped (HTTP " +
          res.status +
          "). Check approval, token and quota.",
      );
    const json = await res.json();
    if (!Array.isArray(json.data)) throw Error("Unexpected search response");
    posts.push(...json.data);
  }
  return posts;
}
export function localScores(texts: string[]): (number | null)[] {
  if (!texts.length) return [];
  mkdirSync("work/swift", { recursive: true });
  const result = spawnSync(
    "swift",
    ["-module-cache-path", "work/swift", "research/sentiment.swift"],
    { input: JSON.stringify(texts), encoding: "utf8", timeout: 120000 },
  );
  if (result.status !== 0)
    throw Error("Local sentiment requires macOS and Swift command line tools.");
  return JSON.parse(result.stdout);
}
const aliases: Record<string, string[]> = {
  "kam-wah": ["金华冰厅"],
  kams: ["甘牌烧鹅"],
  dimdimsum: ["点点心"],
  maks: ["麦奀云吞面世家"],
  australia: ["澳洲牛奶公司"],
  "kau-kee": ["九记牛腩"],
  "hop-yik-tai": ["合益泰小食"],
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[’'\s-]/g, "");
const promo =
  /#(?:ad\b|sponsored|gifted)|paid partnership|sponsored by|hosted by|complimentary meal|廣告|广告|業配|业配|招待|試食邀請|合作推廣/i;
const chinese = /\p{Script=Han}/u;
export function validLink(s: string) {
  return /^https:\/\/(?:www\.)?threads\.(?:net|com)\/@[\w.]+\/post\/[\w-]+\/?$/.test(
    s,
  );
}
function suggest(text: string, score: number | null) {
  if (/[?？]|請問|请问|有冇|求推薦|求推荐|\bnot\b/i.test(text))
    return "unclear";
  const negative =
    /不好吃|唔好食|不推薦|不推荐|不值得|唔值得|踩雷|難食|难吃|失望|overrated|disappointing/i.test(
      text,
    );
  const positive =
    /好吃|好食|推薦|推荐|必吃|值得|再去|delicious|loved|excellent|fantastic/i.test(
      text.replace(/不好吃|唔好食|不推薦|不推荐|不值得|唔值得/g, ""),
    );
  if (positive && negative) return "mixed";
  if (negative || positive) return negative ? "negative" : "positive";
  if (score === null || Math.abs(score) < 0.5) return "unclear";
  return score > 0 ? "positive" : "negative";
}
export function analyse(posts: Post[], model = localScores) {
  const seen = new Set<string>();
  const matches = [];
  for (const post of posts) {
    if (
      !post ||
      typeof post.text !== "string" ||
      !post.text.trim() ||
      !/^\d+$/.test(post.id) ||
      !validLink(post.permalink) ||
      !Number.isFinite(Date.parse(post.timestamp))
    )
      continue;
    const key = norm(post.text);
    if (seen.has(key) || seen.has(post.permalink) || seen.has(post.id))
      continue;
    seen.add(key);
    seen.add(post.id);
    seen.add(post.permalink);
    const found = places.filter((x) =>
      [x.name, x.zh, ...(aliases[x.id] || [])].some(
        (name) => name && key.includes(norm(name)),
      ),
    );
    for (const place of found)
      matches.push({ post, place, ambiguous: found.length > 1 });
  }
  const inputs = matches.filter(
    ({ post, ambiguous }) =>
      !ambiguous &&
      !chinese.test(post.text) &&
      !promo.test(post.text) &&
      /^[\p{ASCII}\p{P}\p{Emoji}\s]+$/u.test(post.text),
  );
  const scores = model(inputs.map((x) => x.post.text.replace(/\s+/g, " ")));
  const byPost = new Map(inputs.map((x, i) => [x.post.id, scores[i]]));
  return matches.map(({ post, place, ambiguous }) => {
    const flagged = promo.test(post.text);
    const score = byPost.get(post.id) ?? null;
    return {
      id: place.id + ":" + post.id,
      restaurantId: place.id,
      url: post.permalink,
      posted: reviewWindow(Date.parse(post.timestamp)).today,
      flagged,
      ambiguous,
      score,
      suggestion: flagged || ambiguous ? "unclear" : suggest(post.text, score),
      approved: false,
      verdict: "",
      summary: "",
    };
  });
}
export type Candidate = ReturnType<typeof analyse>[number] & {
  discussion?: string;
};
export function reviewed(
  batch: { source: string; entries: Candidate[] },
  catalogue: { id: string }[] = places,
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
        (x.discussion !== undefined && !validLink(x.discussion)) ||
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
