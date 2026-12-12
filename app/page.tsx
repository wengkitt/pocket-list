import Guide from "./guide";
import { rankedGuide } from "../db/evidence";
import { connect } from "../db/client";
import { reviewWindow } from "../db/freshness";
import { between, desc } from "drizzle-orm";
import { restaurants, opinions } from "../db/schema";
export const dynamic = "force-dynamic";

export default async function Home() {
  try {
    const db = connect();
    const dates = reviewWindow();
    const [rows, feedback] = await db.batch([
      db.select().from(restaurants),
      db
        .select()
        .from(opinions)
        .where(between(opinions.posted, dates.first, dates.today))
        .orderBy(desc(opinions.posted)),
    ]);
    return (
      <Guide initialDates={dates} {...rankedGuide(rows, feedback, dates)} />
    );
  } catch {
    console.error("Unable to load the live Penang guide.");
    return (
      <Guide
        initialDates={reviewWindow()}
        places={[]}
        feedback={[]}
        unavailable
      />
    );
  }
}
