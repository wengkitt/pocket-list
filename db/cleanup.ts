import { config } from "dotenv";
import { and, count, inArray, lt, sql } from "drizzle-orm";
import { connect } from "./client";
import { opinions } from "./schema";
import { isExpired, reviewWindow } from "./freshness";

config({ path: ".env.local", quiet: true });
async function cleanup() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== "--apply"))
    throw Error("Unexpected argument");
  const apply = args[0] === "--apply";
  const db = connect();
  // Use database time even if the laptop clock is wrong.
  const [stats] = await db
    .select({
      total: count(),
      now: sql<string>`extract(epoch from current_timestamp)*1000`,
    })
    .from(opinions);
  const dates = reviewWindow(Number(stats.now));
  const groups = await db
    .select({ posted: opinions.posted, total: count() })
    .from(opinions)
    .where(lt(opinions.posted, dates.first))
    .groupBy(opinions.posted);
  const expired = groups.filter((g) => isExpired(g.posted, dates));
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "preview",
      total: stats.total,
      keepFrom: dates.first,
      expired: expired.reduce((n, g) => n + g.total, 0),
      skippedDates: groups.length - expired.length,
    }),
  );
  if (!apply || !expired.length) return;
  const result = await db
    .delete(opinions)
    .where(
      and(
        lt(opinions.posted, dates.first),
        inArray(
          opinions.posted,
          expired.map((g) => g.posted),
        ),
      ),
    )
    .returning({ posted: opinions.posted });
  console.log("Deleted expired reviews:", result.length);
}
cleanup().catch(() => {
  console.error(
    "Cleanup failed. Check arguments and database access. Run db:cleanup to verify remaining counts.",
  );
  process.exitCode = 1;
});
