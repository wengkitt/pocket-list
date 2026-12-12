import { pgTable, text, integer, doublePrecision } from "drizzle-orm/pg-core";
export const restaurants = pgTable("restaurants", {
  id: text().primaryKey(),
  aliases: text().array(),
  photo: integer().notNull(),
  name: text().notNull(),
  zh: text().notNull(),
  area: text().notNull(),
  category: text().notNull(),
  dish: text().notNull(),
  local: text().notNull(),
  street: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  source: text().notNull(),
  note: text().notNull(),
  tip: text().notNull(),
});

export const opinions = pgTable("reviewed_opinions", {
  id: text().primaryKey(),
  restaurantId: text()
    .notNull()
    .references(() => restaurants.id),
  url: text().notNull(),
  discussion: text(),
  verdict: text().notNull(),
  summary: text().notNull(),
  posted: text().notNull(),
});

// The original tables stay empty so older deployments can still read them.
export const places = pgTable("places", {
  id: text().primaryKey(),
  name: text().notNull(),
  localName: text(),
  country: text().notNull(),
  city: text().notNull(),
  area: text(),
  address: text().notNull(),
  category: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  source: text().notNull(),
  hours: text(),
  price: text(),
  specialty: text(),
});

import { jsonb, date, boolean, timestamp } from "drizzle-orm/pg-core";
export const verdicts = [
  "Must try",
  "Worth trying",
  "It's okay",
  "Would skip",
] as const;
export type Order = {
  name: string;
  verdict?: (typeof verdicts)[number];
  photo?: string;
};

export const visits = pgTable("visits", {
  id: text().primaryKey(),
  placeId: text()
    .notNull()
    .references(() => places.id),
  visited: date(),
  added: timestamp({ withTimezone: true }).defaultNow().notNull(),
  orders: jsonb().$type<Order[]>().notNull(),
  note: text(),
  favourite: boolean().notNull().default(false),
});
