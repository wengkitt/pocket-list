import { drizzle } from "drizzle-orm/neon-http";
export function connect() {
  if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env.local");
  return drizzle(process.env.DATABASE_URL);
}
