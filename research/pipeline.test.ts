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
