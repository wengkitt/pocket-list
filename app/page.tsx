import Guide from "./guide";
import { connect } from "../db/client";
import { desc } from "drizzle-orm";
import { restaurants, opinions } from "../db/schema";
import { places } from "../db/places";
export const revalidate = 3600;
export default async function Home() {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await connect()
        .select()
        .from(restaurants)
        .orderBy(restaurants.photo);
      if (rows.length) {
        console.info("Serving %d restaurants from Neon.", rows.length);
        const feedback = await connect()
          .select()
          .from(opinions)
          .orderBy(desc(opinions.posted))
          .catch(() => {
            console.error("Reviewed opinions unavailable");
            return [];
          });
        console.info("Loaded %d reviewed opinions.", feedback.length);
        return <Guide places={rows} feedback={feedback} />;
      }
    } catch {
      console.error("Neon unavailable. Serving bundled guide.");
    }
  }
  return <Guide places={places} />;
}
