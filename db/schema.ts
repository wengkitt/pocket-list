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
