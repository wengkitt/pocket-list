import { config } from "dotenv";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { analyse, search, reviewed } from "./pipeline";
import { connect } from "../db/client";
import { opinions } from "../db/schema";
config({ path: ".env.local", quiet: true });

async function run() {
  const [mode, file] = process.argv.slice(2);
  if (mode === "publish") {
    if (!/^work\/threads-\d+\.json$/.test(file || ""))
      throw Error("Choose a reviewed work/threads-<timestamp>.json file");
    const rows = reviewed(JSON.parse(readFileSync(file, "utf8")));
    if (!rows.length) throw Error("No approved opinions");
    const added = await connect()
      .insert(opinions)
      .values(rows)
      .onConflictDoNothing()
      .returning({ id: opinions.id });
    console.log("New reviewed opinions:", added.length);
    return;
  }
  if (mode === "demo") {
    const sample = [
      "I enjoyed every bite of the pineapple bun at Kam Wah Cafe. It was fantastic!",
      "甘牌燒鵝好吃但不值得排隊",
      "點點心好食 #ad",
      "Bakehouse was awful. I hated my visit.",
      "九記牛腩值得去嗎？",
    ];
    const entries = analyse(
      sample.map((text, i) => ({
        text,
        id: String(i),
        timestamp: "2026-01-01",
        permalink: "https://www.threads.com/@fixture/post/" + i,
      })),
    );
    console.log("Synthetic demo only. No database writes.");
    console.table(
      entries.map(({ restaurantId, suggestion, score, flagged }) => ({
        restaurantId,
        suggestion,
        score,
        flagged,
      })),
    );
    return;
  }
  if (mode !== "collect") throw Error("Choose demo, collect or publish");
  const entries = analyse(await search(process.env.THREADS_ACCESS_TOKEN || ""));
  if (!entries.length) {
    console.log("No matching opinions. Check public search approval.");
    return;
  }
  const path = "work/threads-" + Date.now() + ".json";
  mkdirSync("work", { recursive: true });
  writeFileSync(path, JSON.stringify({ source: "threads", entries }, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
  console.log(entries.length, "candidates for manual review in", path);
}
run().catch((e) => {
  console.error(
    e instanceof Error &&
      /^(Set |Only live|Choose |Invalid or|No approved|Local sentiment|Threads search stopped|Unexpected search response)/.test(
        e.message,
      )
      ? e.message
      : "Could not complete research. Check the file, network and credentials.",
  );
  process.exitCode = 1;
});
