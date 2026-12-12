import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewed } from "./pipeline";
import { drafts } from "./notes";
const catalogue = [{ id: "test-branch" }];
const note = {
  restaurantId: "test-branch",
  posted: "2026-01-03",
  discussionPosted: "2026-01-02",
  url: "https://threads.net/@example/post/xyz?tracking=test",
  discussion: "https://www.threads.com/@example/post/abc",
  suggestion: "mixed",
  summary: "Synthetic test note",
  flagged: false,
  approved: true,
  verdict: "negative",
};
test("only approved, unambiguous, unflagged notes from the catalogue can publish", () => {
  const [row] = drafts([note], [], catalogue);
  const batch = { source: "threads", entries: [row] };
  assert.deepEqual(reviewed(batch, catalogue), []);
  Object.assign(row, { approved: true, verdict: "comparison" });
  assert.equal(reviewed(batch, catalogue)[0].verdict, "comparison");
  for (const change of [
    { ambiguous: true },
    { flagged: true },
    { summary: "" },
    { url: "https://www.threads.com.example.org/@test/post/1" },
  ])
    assert.throws(() =>
      reviewed({ ...batch, entries: [{ ...row, ...change }] }, catalogue),
    );
  assert.throws(() => reviewed({ ...batch, source: "demo" }, catalogue));
  assert.throws(() => reviewed(batch, []));
});
test("notes preserve reply provenance and deduplicate across domains", () => {
  const entries = drafts(
    [note, { ...note, url: "https://www.threads.com/@example/post/xyz/" }],
    [],
    catalogue,
  );
  assert.equal(entries.length, 1);
  assert.deepEqual(drafts([note], [entries[0].id], catalogue), []);
  assert.equal(entries[0].discussion, note.discussion);
  assert.equal(entries[0].url, "https://www.threads.com/@example/post/xyz");
  for (const change of [
    { url: "https://example.org/post/abc" },
    { posted: "2026-02-30" },
    { discussionPosted: undefined },
    { discussionPosted: "2025-12-31" },
  ])
    assert.throws(() => drafts([{ ...note, ...change }], [], catalogue));
});
import { isRecent, reviewWindow } from "../db/freshness";
test("Penang reviews expire at local midnight on day 91", () => {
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
test("monthly windows use Penang midnight and complete calendar months", () => {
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
    reviewWindow(Date.parse("2026-11-30T16:00:00Z")).today,
    next.first,
  );
});

import { rankedGuide } from "../db/evidence";
import { additions } from "./catalogue";

test("new branches can start from an empty catalogue and lose eligibility when sources expire", () => {
  const candidate = {
    name: "Test stall",
    zh: "测试",
    area: "Butterworth",
    street: "Test street",
    lat: 5.4,
    lng: 100.37,
    category: "Noodles",
    dish: "Test noodles",
    local: "面",
    source: "https://example.org",
    note: "Example",
    tip: "Example",
    id: "test-branch",
    aliases: ["Test alias"],
    verified: true,
  };
  assert.throws(() => additions([{ ...candidate, lat: 22.3, lng: 114.1 }], []));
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
    discussionPosted: "2026-11-01",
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
  assert.equal(rankedGuide(rows, [], dates).places.length, 0);
  for (const limited of [
    reviews.slice(0, 1),
    reviews.slice(0, 2),
    reviews.map((r) => ({ ...r, discussion: reviews[0].discussion })),
    reviews.map((r) => ({ ...r, url: r.url.replace("@three", "@one") })),
  ]) {
    const guide = rankedGuide(rows, limited, dates);
    assert.equal(guide.feedback.length, limited.length);
    assert.equal(guide.places[0].stats.label, "Newly discovered");
    assert.equal(guide.places[0].stats.score, null);
    assert.equal(guide.places[0].stats.qualified, false);
  }
  const more = reviews.concat(
    reviews.map((r, i) => ({
      ...r,
      url: "https://www.threads.com/@extra" + i + "/post/extra" + i,
    })),
  );
  assert.equal(
    rankedGuide(rows, more, dates).places[0].stats.label,
    "Established",
  );
  const mixed = rankedGuide(
    [...rows, { ...rows[0], id: "new", name: "A new stall" }],
    [
      ...reviews.map((r) => ({ ...r, verdict: "negative" })),
      { ...reviews[0], restaurantId: "new" },
    ],
    dates,
  );
  assert.deepEqual(
    mixed.places.map((p) => p.stats.label),
    ["Emerging", "Newly discovered"],
  );
  const aging = reviews.map((r, i) =>
    i === 0 ? { ...r, posted: "2026-09-03" } : r,
  );
  assert.equal(
    rankedGuide(rows, aging, dates).places[0].stats.label,
    "Emerging",
  );
  assert.equal(
    rankedGuide(rows, aging, reviewWindow(Date.parse("2026-12-02"))).places[0]
      .stats.label,
    "Newly discovered",
  );
  assert.equal(rankedGuide(rows, reviews, dates).places[0].stats.count, 3);
  assert.equal(
    rankedGuide(rows, reviews, reviewWindow(Date.parse("2027-03-01"))).places
      .length,
    0,
  );
});
