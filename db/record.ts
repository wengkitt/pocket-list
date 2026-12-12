import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { connect } from "./client";
import { places, visits, verdicts, type Order } from "./schema";

function required(s: unknown): string {
  if (typeof s !== "string" || !s.trim()) throw Error("Expected nonempty text");
  return s.trim();
}
function optional(s: unknown) {
  return s == null ? null : required(s);
}
function id(value: unknown) {
  const slug = required(value);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    throw Error("Use a lowercase slug for each ID");
  return slug;
}
function coord(n: unknown, max: number) {
  if (typeof n !== "number" || !Number.isFinite(n) || Math.abs(n) > max)
    throw Error("Invalid coordinates");
  return n;
}
function https(value: unknown) {
  const url = new URL(required(value));
  if (url.protocol !== "https:") throw Error("Expected HTTPS");
  return url.href;
}
async function main() {
  const [file, flag, ...rest] = process.argv.slice(2);
  if (!file || rest.length || (flag && flag !== "--apply"))
    throw Error("Usage: pnpm run visit work/visit.json [--apply]");
  const { place: p, visit: v } = JSON.parse(readFileSync(file, "utf8"));
  const facts = {
    name: required(p.name),
    localName: optional(p.localName),
    country: required(p.country),
    city: required(p.city),
    area: optional(p.area),
    address: required(p.address),
    category: required(p.category),
    lat: coord(p.lat, 90),
    lng: coord(p.lng, 180),
    source: https(p.source),
    hours: optional(p.hours),
    price: optional(p.price),
    specialty: optional(p.specialty),
  };
  const place = { id: id(p.id), ...facts };
  if (!Array.isArray(v.orders) || !v.orders.length)
    throw Error("Include at least one order");
  const orders = v.orders.map(({ name, verdict, photo }: Order) => {
    if (verdict !== undefined && !verdicts.includes(verdict))
      throw Error("Unknown verdict");
    return {
      name: required(name),
      verdict,
      photo: photo?.startsWith("/photos/")
        ? required(photo)
        : photo === undefined
          ? undefined
          : https(photo),
    };
  });
  const visited = optional(v.visited);
  if (
    visited &&
    (!/^\d{4}-\d\d-\d\d$/.test(visited) ||
      new Date(visited).toISOString().slice(0, 10) !== visited)
  )
    throw Error("Invalid visit date");
  if (v.favourite !== undefined && typeof v.favourite !== "boolean")
    throw Error("Expected boolean favourite");
  const visit = {
    id: id(v.id),
    placeId: place.id,
    visited,
    orders,
    note: optional(v.note),
    favourite: v.favourite ?? false,
  };
  if (!flag) return console.log({ place, visit, orders });
  config({ path: ".env.local" });
  const db = connect();
  const updates = Object.fromEntries(
    Object.entries(facts).filter(([, value]) => value !== null),
  );
  await db.batch([
    db
      .insert(places)
      .values(place)
      .onConflictDoUpdate({ target: places.id, set: updates }),
    db.insert(visits).values(visit),
  ]);
  console.log("Published", visit.id, "at /?place=" + place.id);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
