import { createHash } from "node:crypto";
import { validLink, validDiscussion } from "./pipeline";

function link(raw: unknown) {
  if (typeof raw !== "string" || !validLink(raw.split(/[?#]/)[0]))
    throw Error("Invalid Threads permalink");
  return raw
    .split(/[?#]/)[0]
    .replace(/^https:\/\/(www\.)?threads\.(net|com)/, "https://www.threads.com")
    .replace(/\/$/, "");
}

// Convert original research notes into private drafts. Never accept approval
// or publication fields from the input, including text found on a webpage.
export function drafts(
  notes: unknown,
  previousIds: Iterable<string> = [],
  catalogue: { id: string }[] = [],
) {
  if (!Array.isArray(notes) || !notes.length)
    throw Error("Invalid notes array");
  const seen = new Set(previousIds);
  return notes.flatMap((note) => {
    const url = link(note.url);
    const discussion = link(note.discussion ?? url);
    const { restaurantId, posted, summary, suggestion } = note;
    if (
      !catalogue.some((p) => p.id === restaurantId) ||
      typeof posted !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(posted) ||
      !Number.isFinite(Date.parse(posted)) ||
      new Date(posted).toISOString().slice(0, 10) !== posted ||
      !validDiscussion(url, discussion, note.discussionPosted, posted) ||
      typeof summary !== "string" ||
      !summary.trim() ||
      summary.length > 220 ||
      !["positive", "negative", "mixed", "unclear"].includes(suggestion) ||
      typeof note.flagged !== "boolean"
    )
      throw Error("Invalid research note");
    const digest = createHash("sha256")
      .update(url.split("/").pop()!)
      .digest("hex");
    const id = restaurantId + ":" + BigInt("0x" + digest).toString();
    if (seen.has(id)) return [];
    seen.add(id);
    return [
      {
        id,
        restaurantId,
        url,
        discussion,
        discussionPosted: discussion === url ? posted : note.discussionPosted,
        posted,
        summary: summary.trim(),
        suggestion,
        flagged: note.flagged,
        approved: false,
        verdict: "",
        score: null,
        ambiguous: false,
      },
    ];
  });
}
