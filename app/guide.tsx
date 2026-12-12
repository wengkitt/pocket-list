"use client";
import { useSearchParams } from "next/navigation";
import { useState, useCallback } from "react";
import {
  Bookmark,
  Search,
  Map as MapIcon,
  LayoutGrid,
  Heart,
  Link2,
  MapPin,
  ArrowLeft,
  NotebookPen,
  ChevronDown,
} from "lucide-react";
import FoodMap from "./map";
import type { places, visits } from "../db/schema";

type Row = {
  place: typeof places.$inferSelect;
  visit: typeof visits.$inferSelect;
};
function Share() {
  const [result, set] = useState("");
  return (
    <button
      className="share"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          set("Copied!");
          setTimeout(() => set(""), 1800);
        } catch {
          window.prompt("Copy this link", location.href);
        }
      }}
    >
      <Link2 size={18} />
      {result || "Share"}
    </button>
  );
}
function Detail({ entries }: { entries: Row[] }) {
  const p = entries[0].place;
  return (
    <article>
      <div className="bar">
        <button
          onClick={() => {
            const url = new URL(location.href);
            url.searchParams.delete("place");
            history.pushState(null, "", url);
          }}
        >
          <ArrowLeft size={18} />
          Back to list
        </button>
        <Share />
      </div>
      <small>{[p.area, p.city, p.country].filter(Boolean).join(" · ")}</small>
      <h1>{p.name}</h1>
      <h2>{p.localName}</h2>
      <aside>
        <b>{[p.category, p.price].filter(Boolean).join(" · ")}</b>
        <p>{p.specialty}</p>
        <p>{p.address}</p>
        <p>{p.hours}</p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}
        >
          Directions ↗
        </a>
        　<a href={p.source}>Check venue details ↗</a>
      </aside>
      {entries.map(({ visit: v }) => (
        <section key={v.id}>
          <h2>
            {v.visited
              ? new Date(v.visited).toLocaleDateString("en-GB", {
                  dateStyle: "long",
                  timeZone: "UTC",
                })
              : "What I had"}{" "}
            {v.favourite && "♥"}
          </h2>
          <p>{v.note}</p>
          {v.orders.map((o, i) => (
            <div className="order" key={i}>
              {o.photo && <img src={o.photo} alt={o.name} />}
              <strong>{o.name}</strong>
              <em>{o.verdict}</em>
            </div>
          ))}
        </section>
      ))}
    </article>
  );
}

export default function Guide({
  rows,
  unavailable,
}: {
  rows: Row[];
  unavailable?: boolean;
}) {
  const params = useSearchParams();
  const get = (key: string) => params.get(key) || "";
  const change = useCallback((key: string, value: string, push = false) => {
    const url = new URL(location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    if (push) history.pushState(null, "", url);
    else history.replaceState(null, "", url);
  }, []);
  const open = useCallback(
    (id: string) => {
      change("place", id, true);
      window.scrollTo(0, 0);
    },
    [change],
  );
  const map = get("view") === "map",
    fav = get("fav") === "1";
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const id = row.place.id;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(row);
  }
  const destination = (p: Row["place"]) => p.city + ", " + p.country;
  const options = (values: string[]) =>
    [...new Set(values)].sort().map((v) => <option key={v}>{v}</option>);
  const items = Array.from(groups.values())
    .filter((entries) => {
      const p = entries[0].place;
      return (
        (!fav || entries.some((r) => r.visit.favourite)) &&
        (!get("city") || destination(p) === get("city")) &&
        (!get("type") || p.category === get("type")) &&
        [
          p.name,
          p.localName,
          p.area,
          p.address,
          p.category,
          destination(p),
          ...entries.flatMap((r) => r.visit.orders.map((o) => o.name)),
        ]
          .join(" ")
          .toLowerCase()
          .includes(get("q").trim().toLowerCase())
      );
    })
    .map((entries) => entries[0].place);
  const selected = groups.get(get("place"));
  return (
    <main>
      <header>
        <a className="brand" href="/">
          <Bookmark fill="currentColor" size={39} />
          <span>
            Pocket List<small>by Weng Kitt</small>
          </span>
        </a>
        {!selected && (
          <>
            <button
              className={fav ? "active" : ""}
              aria-pressed={fav}
              onClick={() => change("fav", fav ? "" : "1")}
            >
              <Heart size={18} fill={fav ? "currentColor" : "none"} />
              Favourites
            </button>
            <Share />
          </>
        )}
      </header>
      {selected ? (
        <Detail entries={selected} />
      ) : unavailable ? (
        <section className="empty">
          <h2>Pocket List is unavailable</h2>
          <a href="">Try again</a>
        </section>
      ) : get("place") ? (
        <section className="empty">
          Place not found. <a href="/">View all places</a>
        </section>
      ) : (
        <>
          <div className="hero">
            <div>
              <small>Weng Kitt’s food journal</small>
              <h1>
                What I ate,
                <br />
                <i>where I went.</i>
              </h1>
              <p>My pocket list of food and drinks from around the world.</p>
            </div>
            <img src="/coffee.svg" alt="" />
          </div>
          <div className="bar">
            <h2>
              {fav ? "My favourites" : "All places"} <span>{items.length}</span>
            </h2>
            <div className="toggle">
              {["List", "Map"].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={map === !!i}
                  onClick={() => change("view", i ? "map" : "")}
                >
                  {i ? <MapIcon size={16} /> : <LayoutGrid size={16} />}
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="filters">
            <label>
              <Search size={20} />
              <input
                aria-label="Search"
                placeholder="Search places, dishes or drinks"
                value={get("q")}
                onChange={(e) => change("q", e.target.value)}
              />
            </label>
            {["city", "type"].map((key, i) => (
              <label key={key}>
                {!i && <MapPin size={17} />}
                <select
                  aria-label={i ? "Category" : "Destination"}
                  value={get(key)}
                  onChange={(e) => change(key, e.target.value)}
                >
                  <option value="">
                    {i ? "All categories" : "All destinations"}
                  </option>
                  {options(
                    rows.map(({ place: p }) =>
                      i ? p.category : destination(p),
                    ),
                  )}
                </select>
                <ChevronDown size={16} />
              </label>
            ))}
          </div>
          {map && <FoodMap items={items} open={open} />}
          {!items.length ? (
            <section className="empty">
              <NotebookPen size={35} />
              <h2>
                {!rows.length && !fav && !get("q")
                  ? "First entry coming soon"
                  : "No matching places"}
              </h2>
              {fav || get("q") || get("city") || get("type") ? (
                <a href="/">Clear filters</a>
              ) : (
                <p>I’ll share my first stop and what I ordered here.</p>
              )}
            </section>
          ) : (
            <div className="grid">
              {items.map((p, i) => {
                const entries = groups.get(p.id)!;
                const orders = entries.flatMap((r) => r.visit.orders);
                const photo = orders.find((o) => o.photo)?.photo;
                return (
                  <a
                    key={p.id}
                    href={
                      "?" +
                      new URLSearchParams([
                        ...params.entries(),
                        ["place", p.id],
                      ])
                    }
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                        e.preventDefault();
                        open(p.id);
                      }
                    }}
                  >
                    {photo && <img alt="" src={photo} />}
                    <small>
                      {map && i + 1 + ". "}
                      {destination(p)}
                    </small>
                    <h2>
                      {p.name} {entries.some((r) => r.visit.favourite) && "♥"}
                    </h2>
                    <p>
                      {p.category} · {entries.length}{" "}
                      {entries.length === 1 ? "visit" : "visits"}
                    </p>
                    {[...new Set(orders.map((o) => o.name))].join(" · ")}
                  </a>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}
