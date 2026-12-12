import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, search, queries, reviewed } from "./pipeline";
function post(text: string, i = 0) {
  return {
    id: String(i),
    timestamp: "2026-01-01",
    text,
    permalink: "https://www.threads.net/@test/post/" + i,
  };
}
test("search uses bearer auth and bounded keyword requests", async () => {
  let count = 0;
  const posts = await search("secret", async (url, options) => {
    assert.equal(
      (options?.headers as Record<string, string>).Authorization,
      "Bearer secret",
    );
    assert.ok(
      String(url).startsWith("https://graph.threads.com/v1.0/keyword_search?"),
    );
    assert.ok(!String(url).includes("secret"));
    count++;
    return Response.json({ data: [post("金華冰廳好吃")] });
  });
  assert.equal(count, queries.length);
  assert.equal(analyse(posts).length, 1);
});
test("missing token and rate limit stop the run", async () => {
  await assert.rejects(search(""), /THREADS_ACCESS_TOKEN/);
  await assert.rejects(
    search("token", async () => new Response("", { status: 429 })),
    /429/,
  );
});
test("deduplication, multilingual signals, ambiguous mentions and no raw text in output", () => {
  const input = [
    "金華冰廳好吃",
    "金华冰厅不推荐",
    "甘牌燒鵝好吃但不值得排隊",
    "九記牛腩好吃嗎？",
    "Bakehouse and Kam Wah Cafe",
    "Bakehouse is amazing",
    "Bakehouse is amazing",
    "irrelevant",
  ].map(post);
  const entries = analyse(input, (t) => {
    assert.deepEqual(t, ["Bakehouse is amazing"]);
    return [0.9];
  });
  assert.deepEqual(
    entries.map((e) => e.suggestion),
    [
      "positive",
      "negative",
      "mixed",
      "unclear",
      "unclear",
      "unclear",
      "positive",
    ],
  );
  assert.ok(!JSON.stringify(entries).includes("amazing"));
});
test("require explicit approval, a safe source and a summary. Block promotions and demos", () => {
  const [row] = analyse([post("點點心好吃")]);
  const batch = { source: "threads", entries: [row] };
  assert.deepEqual(reviewed(batch), []);
  Object.assign(row, { approved: true, verdict: "positive" });
  assert.throws(() => reviewed(batch));
  row.summary = "Enjoyed the dumplings.";
  assert.equal(reviewed(batch).length, 1);
  row.verdict = "comparison";
  assert.equal(reviewed(batch)[0].verdict, "comparison");
  assert.throws(() =>
    reviewed({ ...batch, entries: [{ ...row, ambiguous: true }] }),
  );
  assert.throws(() => reviewed({ ...batch, source: "demo" }));
  row.url = "https://www.threads.com.example.org/@test/post/1";
  assert.throws(() => reviewed(batch));
  const [ad] = analyse([post("點點心 #ad")]);
  assert.throws(() =>
    reviewed({
      ...batch,
      entries: [{ ...ad, approved: true, verdict: "positive", summary: "Ad" }],
    }),
  );
});

import { drafts } from "./notes";
test("notes preserve reply provenance, deduplicate across domains and cannot auto-publish", () => {
  const note = {
    restaurantId: "kams",
    posted: "2026-01-03",
    url: "https://threads.net/@example/post/xyz?tracking=test",
    discussion: "https://www.threads.com/@example/post/abc",
    suggestion: "mixed",
    summary: "Synthetic test note",
    flagged: false,
    approved: true,
    verdict: "negative",
  };
  const entries = drafts([
    note,
    { ...note, url: "https://www.threads.com/@example/post/xyz/" },
  ]);
  assert.equal(entries.length, 1);
  assert.deepEqual(drafts([note], [entries[0].id]), []);
  assert.equal(entries[0].discussion, note.discussion);
  assert.equal(entries[0].url, "https://www.threads.com/@example/post/xyz");
  assert.deepEqual(reviewed({ source: "threads", entries }), []);
  assert.throws(() =>
    drafts([{ ...note, url: "https://example.org/post/abc" }]),
  );
  assert.throws(() => drafts([{ ...note, posted: "2026-02-30" }]));
});

import { isRecent, reviewWindow } from "../db/freshness";
test("Hong Kong reviews expire at local midnight on day 91", () => {
  const midnight = Date.parse("2026-12-12T16:00:00Z");
  const dates = reviewWindow(midnight - 1);
  assert.equal(dates.today, "2026-12-12");
  assert.equal(dates.first, "2026-09-14");
  assert.equal(dates.untilMidnight, 1);
  assert.ok(isRecent("2026-09-14", dates));
  assert.ok(!isRecent("2026-09-14", reviewWindow(midnight)));
  assert.ok(isRecent("2026-12-12", dates));
  for (const d of [
    "2026-09-13",
    "2026-12-13",
    "2026-11-31",
    "unknown",
    "2026-1-1",
  ])
    assert.ok(!isRecent(d, dates));
});

import { isExpired } from "../db/freshness";
test("cleanup only removes real dates strictly before the visible window", () => {
  const w = reviewWindow(Date.parse("2026-12-12T03:00:00Z"));
  assert.ok(isExpired("2026-09-13", w));
  for (const date of [
    "2026-09-14",
    "2026-12-12",
    "2026-12-13",
    "2026-02-30",
    "",
    "2026-01",
    "not-a-date",
  ])
    assert.equal(isExpired(date, w), false);
});

import { researchWindow, inResearchWindow } from "../db/freshness";
test("monthly windows use Hong Kong midnight and complete calendar months", () => {
  const first = researchWindow(Date.parse("2026-12-31T15:59:59Z"));
  const next = researchWindow(Date.parse("2026-12-31T16:00:00Z"));
  assert.deepEqual(first, { first: "2026-11-01", last: "2026-11-30" });
  assert.deepEqual(next, { first: "2026-12-01", last: "2026-12-31" });
  assert.equal(researchWindow(Date.parse("2028-03-01")).last, "2028-02-29");
  assert.equal(researchWindow(Date.parse("2027-03-01")).last, "2027-02-28");
  for (const d of [first.first, first.last])
    assert.ok(inResearchWindow(d, first));
  for (const d of ["2026-10-31", "2026-11-31", next.first])
    assert.ok(!inResearchWindow(d, first));
  assert.ok(isRecent("2026-10-30", reviewWindow(Date.parse("2026-12-13"))));
  assert.equal(
    analyse([{ ...post("金華冰廳好吃"), timestamp: "2026-11-30T16:00:00Z" }])[0]
      .posted,
    next.first,
  );
});

import { rankedGuide } from "../db/evidence";
import { additions } from "./catalogue";
import { places } from "../db/places";
test("new branches can start from an empty catalogue and lose eligibility when sources expire", () => {
  const candidate = {
    ...places[0],
    id: "test-branch",
    aliases: ["Test alias"],
    verified: true,
  };
  const rows = additions([candidate], []);
  assert.equal(rows[0].photo, -1);
  assert.deepEqual(additions([candidate], rows), []);
  assert.throws(() => additions([{ ...candidate, id: "duplicate" }], rows));
  assert.throws(() => additions([{ ...candidate, verified: false }], []));
  const notes = ["one", "two", "three"].map((handle, i) => ({
    restaurantId: candidate.id,
    url: "https://www.threads.com/@" + handle + "/post/test" + i,
    discussion: "https://www.threads.com/@topic/post/root" + (i % 2),
    posted: "2026-11-03",
    summary: "Test note",
    suggestion: "positive",
    flagged: false,
  }));
  const entries = drafts(notes, [], rows).map((x) => ({
    ...x,
    approved: true,
    verdict: "positive",
  }));
  const reviews = reviewed({ source: "threads", entries }, rows);
  const dates = reviewWindow(Date.parse("2026-12-01"));
  assert.equal(
    rankedGuide(rows, reviews.slice(0, 2), dates).feedback.length,
    0,
  );
  assert.equal(
    rankedGuide(
      rows,
      reviews.map((r) => ({ ...r, discussion: reviews[0].discussion })),
      dates,
    ).places.length,
    0,
  );
  assert.equal(
    rankedGuide(
      rows,
      reviews.map((r) => ({ ...r, url: r.url.replace("@three", "@one") })),
      dates,
    ).places.length,
    0,
  );
  assert.equal(rankedGuide(rows, reviews, dates).places[0].stats.count, 3);
  assert.equal(
    rankedGuide(rows, reviews, reviewWindow(Date.parse("2027-03-01"))).places
      .length,
    0,
  );
});
