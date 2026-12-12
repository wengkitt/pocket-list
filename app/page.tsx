import Guide from "./guide";
import { connect } from "../db/client";
import { places, visits } from "../db/schema";
import { desc, eq } from "drizzle-orm";
export const dynamic = "force-dynamic";
export default async function Home() {
  try {
    const rows = await connect()
      .select({ place: places, visit: visits })
      .from(visits)
      .innerJoin(places, eq(places.id, visits.placeId))
      .orderBy(desc(visits.added));
    return <Guide rows={rows} />;
  } catch {
    console.error("Could not read Pocket List");
    return <Guide rows={[]} unavailable />;
  }
}
