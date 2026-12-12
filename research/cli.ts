import { additions } from "./catalogue";
import { evidence } from "../db/evidence";
import { restaurants } from "../db/schema";
import { inResearchWindow, researchWindow } from "../db/freshness";
import { inArray } from "drizzle-orm";
import { drafts } from "./notes";
import { config } from "dotenv";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { analyse, search, reviewed } from "./pipeline";
import { connect } from "../db/client";
import { opinions } from "../db/schema";
config({ path: ".env.local", quiet: true });

function previousIds(): string[] {
  return readdirSync("work")
    .filter((name) => /^threads-\d+\.json$/.test(name))
    .flatMap((name) => {
      const batch = JSON.parse(readFileSync("work/" + name, "utf8"));
      return batch.entries.map((entry: { id: string }) => entry.id);
    });
}

async function run() {
  const dates = researchWindow();
  const [mode, file] = process.argv.slice(2);
  if (mode === "window") {
    console.log(JSON.stringify(dates));
    return;
  }
  const catalogue = async () => connect().select().from(restaurants);
  if (mode === "catalogue") {
    const all = await catalogue();
    const reviews = await connect().select().from(opinions);
    console.log(
      JSON.stringify(
        all.map(({ id, name, zh, area, street, aliases }) => ({
          id,
          name,
          zh,
          area,
          street,
          aliases,
          ...evidence(reviews.filter((r) => r.restaurantId === id)),
        })),
        null,
        2,
      ),
    );
    return;
  }
  if (mode === "register") {
    if (!/^work\/venues-\d{8}\.json$/.test(file || ""))
      throw Error("Choose work/venues-YYYYMMDD.json");
    const rows = additions(
      JSON.parse(readFileSync(file, "utf8")),
      await catalogue(),
    );
    if (rows.length) await connect().insert(restaurants).values(rows);
    console.log(
      "Registered candidates:",
      rows.map((r) => r.id),
    );
    return;
  }
  if (mode === "publish") {
    if (!/^work\/threads-\d+\.json$/.test(file || ""))
      throw Error("Choose a reviewed work/threads-<timestamp>.json file");
    const rows = reviewed(
      JSON.parse(readFileSync(file, "utf8")),
      await catalogue(),
    ).filter((row) => inResearchWindow(row.posted, dates));
    if (!rows.length)
      throw Error("No approved opinions within the previous calendar month");
    const added = await connect()
      .insert(opinions)
      .values(rows)
      .onConflictDoNothing()
      .returning({ id: opinions.id });
    const stored = await connect()
      .select()
      .from(opinions)
      .where(
        inArray(
          opinions.id,
          rows.map((r) => r.id),
        ),
      );
    if (
      !rows.every((r) =>
        stored.some(
          (o) =>
            o.id === r.id &&
            o.summary === r.summary &&
            o.verdict === r.verdict &&
            o.url === r.url &&
            o.posted === r.posted &&
            o.discussion === r.discussion &&
            o.restaurantId === r.restaurantId,
        ),
      )
    )
      throw Error(
        "Invalid published batch. Check stored rows before retrying.",
      );
    console.log(
      "New reviewed opinions:",
      added.length,
      "Verified in Neon:",
      stored.length,
    );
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
  if (mode !== "collect" && mode !== "import")
    throw Error(
      "Choose window, catalogue, register, demo, collect, import or publish",
    );
  if (mode === "import" && !/^work\/[a-zA-Z0-9_-]+\.json$/.test(file || ""))
    throw Error("Choose a notes file in work/");

  const candidates =
    mode === "import"
      ? drafts(
          JSON.parse(readFileSync(file, "utf8")),
          previousIds(),
          await catalogue(),
        )
      : analyse(await search(process.env.THREADS_ACCESS_TOKEN || ""));
  const entries = candidates.filter((row) =>
    inResearchWindow(row.posted, dates),
  );
  if (!entries.length) {
    console.log(
      mode === "import"
        ? "No new findings within the previous calendar month."
        : "No matching opinions. Check public search approval.",
    );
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
