import { config } from "dotenv";
import { places } from "./places";
import { restaurants } from "./schema";
import { connect } from "./client";
config({ path: ".env.local" });
connect()
  .insert(restaurants)
  .values(places)
  .onConflictDoNothing()
  .then(() => console.log("Guide seeded"));
