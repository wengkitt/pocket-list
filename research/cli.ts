import { additions } from "./catalogue";
import { evidence } from "../db/evidence";
import { restaurants } from "../db/schema";
import { inResearchWindow, researchWindow } from "../db/freshness";
import { inArray } from "drizzle-orm";
import { drafts } from "./notes";
import { config } from "dotenv";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { reviewed } from "./pipeline";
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
  const [mode, file, sort = "top"] = process.argv.slice(2);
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
  if (mode === "collect" || mode === "replies") {
    if (!file)
      throw Error(
        "Choose a search term for collect or a numeric post ID for replies",
      );
    const result = spawnSync(
      "work/scraper-env/bin/python",
      ["-I", "research/scraper.py", mode, dates.first, dates.last, file, sort],
      {
        stdio: "inherit",
        timeout: 120000,
        env: {
          NODE_ENV: process.env.NODE_ENV,
          PATH: process.env.PATH,
          LANG: "en_US.UTF-8",
        },
      },
    );
    if (result.error || result.status !== 0)
      throw Error(
        "Threads scraper failed. Check setup and access before continuing.",
      );
    return;
  }
  if (mode !== "import")
    throw Error(
      "Choose window, catalogue, register, collect, replies, import or publish",
    );
  if (!/^work\/[a-zA-Z0-9_-]+\.json$/.test(file || ""))
    throw Error("Choose a notes file in work/");
  const candidates = drafts(
    JSON.parse(readFileSync(file, "utf8")),
    previousIds(),
    await catalogue(),
  );
  const entries = candidates.filter((row) =>
    inResearchWindow(row.posted, dates),
  );
  if (!entries.length) {
    console.log("No new findings within the previous calendar month.");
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
      /^(Set |Only live|Choose |Invalid or|No approved|Threads scraper)/.test(
        e.message,
      )
      ? e.message
      : "Could not complete research. Check the file, network and credentials.",
  );
  process.exitCode = 1;
});
