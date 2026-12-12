"use client";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  Heart,
  Map,
  Compass,
  Search,
  MapPin,
  ArrowUpRight,
  ArrowRight,
  SlidersHorizontal,
  X,
  ChevronDown,
  LayoutGrid,
  Flame,
  Share2,
  Download,
  Utensils,
  Check,
} from "lucide-react";
import type { Place } from "../db/places";
import FoodMap from "./map";
const categories = [
  "All spots",
  "Dim sum",
  "Noodles",
  "Roast meats",
  "Cha chaan teng",
  "Street food",
  "Bakeries",
];
const symbols = ["", "🥟", "🍜", "🍗", "☕", "🍢", "🥐"];
const tabs = ["Discover", "Worth the hype?", "Map", "Saved"];
const key = "unhyped-hk";
const normalize = (s: string) => s.toLowerCase().replace(/[’'\s-]/g, "");
function maps(p: Place) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent([p.name, p.street, p.area, "Hong Kong"].join(", "))
  );
}
function publisher(url: string) {
  return url.includes("michelin")
    ? "Michelin Guide"
    : url.includes("discoverhongkong")
      ? "Hong Kong Tourism Board"
      : url.includes("openrice")
        ? "OpenRice"
        : "Official website";
}
import type { opinions } from "../db/schema";
type Feedback = typeof opinions.$inferSelect;
function Discussions({
  place,
  feedback,
}: {
  place: Place;
  feedback: Feedback[];
}) {
  const entries = feedback.filter((o) => o.restaurantId === place.id);
  return (
    <section className="discussions">
      <h4>From Threads</h4>
      {entries.length ? (
        entries.map((o) => (
          <div key={o.id}>
            <strong>
              {o.verdict} · {o.posted}
            </strong>
            <p>{o.summary}</p>
            <a className="source" href={o.url} target="_blank" rel="noreferrer">
              Original discussion <ArrowUpRight />
            </a>
          </div>
        ))
      ) : (
        <p>No reviewed opinions yet.</p>
      )}
      <a
        className="source"
        href={
          "https://www.threads.com/search?q=" +
          encodeURIComponent(place.name + " " + place.area + " Hong Kong")
        }
        target="_blank"
        rel="noreferrer"
      >
        Search Threads <ArrowUpRight />
      </a>
    </section>
  );
}
export default function Guide({
  places,
  feedback = [],
}: {
  places: Place[];
  feedback?: Feedback[];
}) {
  const [tab, setTab] = useState(0),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState(0),
    [area, setArea] = useState(""),
    [sort, setSort] = useState("Guide order");
  const [saved, setSaved] = useState<string[]>([]),
    [active, setActive] = useState(""),
    [notice, message] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    results = useRef<HTMLElement>(null);
  const p = places.find((x) => x.id === active);
  const open = useCallback((id: string) => {
    window.location.hash = id;
  }, []);
  useEffect(() => {
    function read() {
      setActive(decodeURIHash());
    }
    function decodeURIHash() {
      return window.location.hash.slice(1);
    }
    read();
    window.addEventListener("hashchange", read);
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(data))
        setSaved(data.filter((id) => places.some((p) => p.id === id)));
    } catch {
      message("Browser storage unavailable. Saves may only last this visit.");
    }
    return () => window.removeEventListener("hashchange", read);
  }, [places]);
  useEffect(() => {
    if (p) dialog.current?.showModal();
    else dialog.current?.close();
    message("");
  }, [p]);
  function close() {
    history.replaceState(null, "", location.pathname + location.search);
    setActive("");
  }
  function save(id: string) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      message("Storage unavailable. Changes only last this visit.");
    }
  }
  function reset() {
    setCategory(0);
    setArea("");
    setQuery("");
    setSort("Guide order");
  }
  function go(i: number) {
    reset();
    setTab(i);
    window.scrollTo(0, 0);
  }
  const items = useMemo(() => {
    const matches = places.filter(
      (x) =>
        (tab !== 3 || saved.includes(x.id)) &&
        (!category || categories[category] === x.category) &&
        (!area || area === x.area) &&
        query
          .trim()
          .split(/\s+/)
          .every((w) =>
            normalize(
              [
                x.name,
                x.zh,
                x.area,
                x.street,
                x.category,
                x.local,
                x.dish,
                "Hong Kong 香港",
                x.photo === 0
                  ? "pineapple bolo bao milk tea 菠萝油 金华冰厅"
                  : x.photo === 2
                    ? "shrimp dumplings 点心 虾饺"
                    : x.photo === 3
                      ? "wonton 云吞面"
                      : x.photo === 1
                        ? "烧鹅饭"
                        : "",
              ].join(" "),
            ).includes(normalize(w)),
          ),
    );
    return sort === "Name A–Z"
      ? matches.sort((a, b) => a.name.localeCompare(b.name))
      : matches;
  }, [places, tab, saved, category, area, query, sort]);
  function download() {
    const file = items
      .map((x) =>
        [
          x.name + " " + x.zh,
          x.street + ", " + x.area,
          x.dish + " " + x.local,
          maps(x),
        ].join("\n"),
      )
      .join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([file], { type: "text/plain;charset=utf-8" }),
    );
    a.download = "Hong-Kong-food-list.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <button className="brand" onClick={() => go(0)}>
            <svg
              width="42"
              height="43"
              viewBox="0 0 44 44"
              fill="currentColor"
              aria-hidden
            >
              <path d="M2 20h40c-1 9-8 16-15 17v2H15v-2C8 35 3 29 2 20Z" />
              <path
                d="M17 17 39 3M25 17l17-7M6 17q6-10 13-5"
                stroke="currentColor"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M9 25q2 4 6 6"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            unhyped<span>.</span>
          </button>
          <nav>
            {[Compass, Flame, Map].map((Icon, i) => (
              <button key={i} aria-pressed={tab === i} onClick={() => go(i)}>
                <Icon />
                {tabs[i]}
              </button>
            ))}
          </nav>
          <button
            className="saveNav"
            aria-pressed={tab === 3}
            onClick={() => go(3)}
          >
            <Heart /> Saved {saved.length > 0 && <b>{saved.length}</b>}
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className={"hero h" + tab}>
          <h1>
            {["Hong Kong", "Worth the hype?", "Food map", "Saved spots"][tab]}
            {!tab && <span lang="zh-Hant">香港</span>}
          </h1>
          <p>
            {
              [
                "Discover what to eat and where to try it.",
                "Look up a spot for the highlights and trade-offs.",
                "Find a bite in your neighbourhood.",
                "Your Hong Kong food list, saved in this browser.",
              ][tab]
            }
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              results.current?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Search />
            <input
              type="search"
              aria-label="Search restaurants, dishes or areas"
              placeholder="Search food or places..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button aria-label="Show results">
              <ArrowRight />
            </button>
          </form>
        </section>
        <div className="categories">
          {categories.map((c, i) => (
            <button
              key={i}
              aria-pressed={i === category}
              onClick={() => setCategory(i)}
            >
              {i ? <span aria-hidden>{symbols[i]}</span> : <LayoutGrid />}
              {c}
            </button>
          ))}
        </div>
        <section ref={results} className="results">
          <div className="tools flex items-center justify-between gap-2 flex-wrap">
            <h2>
              {query
                ? "Search results"
                : tab === 3
                  ? "Saved spots"
                  : tab === 1
                    ? "Restaurant checks"
                    : category
                      ? categories[category]
                      : "Explore spots"}{" "}
              <small>{items.length}</small>
            </h2>
            <div className="flex gap-2">
              {tab === 3 && !!items.length && (
                <button className="control" onClick={download}>
                  <Download />
                  Export
                </button>
              )}
              <label className="control">
                <SlidersHorizontal />
                {area || "All areas"}
                <ChevronDown />
                <select
                  aria-label="Filter by area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  <option value="">All areas</option>
                  {[...new Set(places.map((x) => x.area))].sort().map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label className="control">
                {sort}
                <ChevronDown />
                <select
                  aria-label="Sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option>Guide order</option>
                  <option>Name A–Z</option>
                </select>
              </label>
            </div>
          </div>
          {!p && notice && <p role="status">{notice}</p>}
          {!items.length ? (
            <div className="empty">
              <h3>
                {tab === 3 && !saved.length
                  ? "Tap a heart to save your first spot."
                  : "No spots match those filters."}
              </h3>
              <button
                className="cta"
                onClick={() => (tab === 3 && !saved.length ? go(0) : reset())}
              >
                {tab === 3 && !saved.length
                  ? "Explore Hong Kong"
                  : "Clear filters"}
              </button>
            </div>
          ) : (
            <>
              {tab === 2 && <FoodMap items={items} open={open} />}
              <div className="cards grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((x, i) => (
                  <article key={x.id}>
                    <button className="card" onClick={() => open(x.id)}>
                      <div className="photo">
                        <img src={"/" + x.photo + ".webp"} alt={x.dish} />
                        <span>
                          {tab === 2 ? i + 1 + " · " : ""}
                          {x.category}
                        </span>
                      </div>
                      <div className="info">
                        <h3>
                          {x.name}
                          <ArrowUpRight />
                        </h3>
                        <div className="muted flex items-center gap-1">
                          <MapPin />
                          {x.area}
                          {x.zh && (
                            <>
                              {" "}
                              <i /> {x.zh}
                            </>
                          )}
                        </div>
                        <div className="dish">
                          <Utensils />
                          {x.dish}
                        </div>
                        {tab === 1 && <p className="pt-3">{x.tip}</p>}
                      </div>
                    </button>
                    <button
                      className="heart"
                      aria-label={"Save " + x.name}
                      aria-pressed={saved.includes(x.id)}
                      onClick={() => save(x.id)}
                    >
                      <Heart />
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
        <footer>
          Hong Kong field guide · Curated from published sources. Illustrative
          AI images. No live Threads ratings.
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        {p && (
          <div className="detail">
            <button className="heart" aria-label="Close" onClick={close}>
              <X />
            </button>
            <img src={"/" + p.photo + ".webp"} alt={p.dish} />
            <div className="copy">
              <div className="muted">
                {p.area} · {p.category} · Illustrative image
              </div>
              <h2>
                {p.name} <span>{p.zh}</span>
              </h2>
              <h4>What to order</h4>
              <strong>
                {p.dish} · {p.local}
              </strong>
              <p>{p.note}</p>
              <h4>Worth the hype?</h4>
              <p>{p.tip}</p>
              <h4>Find it</h4>
              <p>
                {p.street}, {p.area}
              </p>
              <a
                className="source"
                href={p.source}
                target="_blank"
                rel="noreferrer"
              >
                Listing at {publisher(p.source)} <ArrowUpRight />
              </a>
              <Discussions place={p} feedback={feedback} />
              <div className="actions">
                <a
                  className="cta"
                  href={maps(p)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin />
                  Directions
                </a>
                <button className="control" onClick={() => save(p.id)}>
                  {saved.includes(p.id) ? (
                    <>
                      <Check />
                      Saved
                    </>
                  ) : (
                    <>
                      <Heart />
                      Save
                    </>
                  )}
                </button>
                <button
                  className="control"
                  aria-label="Copy link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(location.href);
                      message("Link copied");
                    } catch {
                      message(location.href);
                    }
                  }}
                >
                  <Share2 />
                </button>
              </div>
              <div role="status">{notice}</div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
