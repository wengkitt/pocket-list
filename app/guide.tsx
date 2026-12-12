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
const standardCategories = [
  "All spots",
  "Hawker food",
  "Noodles",
  "Rice dishes",
  "Cafés",
  "Nyonya",
  "Desserts",
];
const symbols = ["", "🥟", "🍜", "🍛", "☕", "🍢", "🍧"];
const tabs = ["Discover", "Worth the hype?", "Map", "Saved"];
const key = "unhyped-penang";
const normalize = (s: string) => s.toLowerCase().replace(/[’'\s-]/g, "");
function maps(p: Place) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(
      [p.name, p.street, p.area, "Penang, Malaysia"].join(", "),
    )
  );
}
function publisher(url: string) {
  return url.includes("michelin") ? "Michelin Guide" : "Venue source";
}
import { reviewDays, reviewWindow } from "../db/freshness";
import { rankedGuide } from "../db/evidence";
import type { opinions } from "../db/schema";
type Feedback = typeof opinions.$inferSelect;
type Listing = ReturnType<typeof rankedGuide>["places"][number];
function tier(place: Listing) {
  return (
    <span
      className={
        place.stats.qualified
          ? "tier " + place.stats.label.toLowerCase()
          : "tier limited"
      }
    >
      {place.stats.label}
      {!place.stats.qualified && " · Limited evidence"}
    </span>
  );
}
function Discussions({
  place,
  feedback,
}: {
  place: Listing;
  feedback: Feedback[];
}) {
  const entries = feedback.filter((o) => o.restaurantId === place.id);
  const { stats } = place;
  return (
    <section className="discussions">
      <h4>From Threads · Last {reviewDays} days</h4>
      <p>
        {stats.count} {stats.count === 1 ? "account" : "accounts"} across{" "}
        {stats.discussions}{" "}
        {stats.discussions === 1 ? "discussion" : "discussions"} ·{" "}
        {stats.positive} positive, {stats.negative} negative
      </p>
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
        <p>No recent Threads reviews for this spot.</p>
      )}
      <a
        className="source"
        href={
          "https://www.threads.com/search?q=" +
          encodeURIComponent(place.name + " " + place.area + " Penang")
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
  places: initialPlaces,
  feedback: initialFeedback,
  initialDates,
  unavailable = false,
}: {
  places: Listing[];
  feedback: Feedback[];
  initialDates: ReturnType<typeof reviewWindow>;
  unavailable?: boolean;
}) {
  const [dates, setDates] = useState(initialDates);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const current = reviewWindow();
      setDates((old) => (old.today === current.today ? old : current));
      timer = setTimeout(refresh, current.untilMidnight + 50);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const { places, feedback } = useMemo(
    () =>
      dates.today === initialDates.today
        ? { places: initialPlaces, feedback: initialFeedback }
        : rankedGuide(initialPlaces, initialFeedback, dates),
    [initialPlaces, initialFeedback, dates, initialDates],
  );
  const categories = useMemo(
    () => [
      ...new Set([...standardCategories, ...places.map((p) => p.category)]),
    ],
    [places],
  );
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
        (tab !== 1 || x.stats.qualified) &&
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
                ...(x.aliases ?? []),
                x.area,
                x.street,
                x.category,
                x.local,
                x.dish,
                "Penang Pulau Pinang Malaysia 槟城 檳城",
              ].join(" "),
            ).includes(normalize(w)),
          ),
    );
    return sort === "Name A–Z"
      ? matches.sort((a, b) => a.name.localeCompare(b.name))
      : matches;
  }, [places, tab, saved, category, area, query, sort, categories]);
  const showExplore =
    (tab === 3 && !saved.length) ||
    (tab === 1 && !places.some((x) => x.stats.qualified));
  function download() {
    const file = items
      .map((x) =>
        [
          x.name + " " + x.zh,
          x.street + ", " + x.area,
          x.stats.label + (x.stats.qualified ? "" : " · Limited evidence"),
          x.dish + " " + x.local,
          maps(x),
        ].join("\n"),
      )
      .join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([file], { type: "text/plain;charset=utf-8" }),
    );
    a.download = "Penang-food-list.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  return (
    <>
      <header className={places.length ? "" : "prelaunch"}>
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
          {places.length ? (
            <>
              <nav>
                {[Compass, Flame, Map].map((Icon, i) => (
                  <button
                    key={i}
                    aria-pressed={tab === i}
                    onClick={() => go(i)}
                  >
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
            </>
          ) : (
            <span className="city-label">
              <MapPin /> Penang
            </span>
          )}
        </div>
      </header>
      <main className="wrap">
        <section className={"hero h" + tab}>
          <h1>
            {["Penang", "Worth the hype?", "Food map", "Saved spots"][tab]}
            {!tab && <span lang="zh-Hans">槟城</span>}
          </h1>
          <p>
            {
              [
                "From George Town to Butterworth, find your next meal.",
                "Ranked spots have at least 3 accounts across 2 or more Threads discussions.",
                "Find a bite in your neighbourhood.",
                "Your Penang food list, saved in this browser.",
              ][tab]
            }
          </p>
          {!!places.length && (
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
          )}
        </section>
        {!places.length ? (
          <section className="launch" role="status">
            <div className="launch-icon">
              <Utensils />
            </div>
            <h2>
              {unavailable
                ? "The guide is temporarily unavailable"
                : "No spots published yet"}
            </h2>
            <p>
              {unavailable
                ? "We couldn’t load the latest restaurants. Please try again shortly."
                : "Places appear here once they have a reviewed Threads opinion from the past 90 days."}
            </p>
            <button className="control" onClick={() => location.reload()}>
              {unavailable ? "Try again" : "Check for updates"}
            </button>
          </section>
        ) : (
          <>
            <div className="categories">
              {categories.map((c, i) => (
                <button
                  key={i}
                  aria-pressed={i === category}
                  onClick={() => setCategory(i)}
                >
                  {i ? (
                    <span aria-hidden>{symbols[i] ?? "🍽️"}</span>
                  ) : (
                    <LayoutGrid />
                  )}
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
                        ? "Ranked spots"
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
                      {[...new Set(places.map((x) => x.area))]
                        .sort()
                        .map((a) => (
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
                    {showExplore
                      ? tab === 1
                        ? "No spots qualify for ranking yet."
                        : "Tap a heart to save your first spot."
                      : "No spots match those filters."}
                  </h3>
                  <button
                    className="cta"
                    onClick={() => (showExplore ? go(0) : reset())}
                  >
                    {showExplore ? "Explore Penang" : "Clear filters"}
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
                            <div
                              className="dish-cover"
                              lang={
                                /\p{Script=Han}/u.test(x.local) ? "zh" : "ms"
                              }
                            >
                              {x.local}
                            </div>
                            <span>
                              {tab === 2 ? i + 1 + " · " : ""}
                              {x.category}
                              {" · "}
                              {x.stats.count}{" "}
                              {x.stats.count === 1 ? "account" : "accounts"}
                            </span>
                          </div>
                          <div className="info">
                            {tier(x)}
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
          </>
        )}
        <footer>Penang, Malaysia · Recommendations from Threads</footer>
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
            <div
              className="dish-cover"
              lang={/\p{Script=Han}/u.test(p.local) ? "zh" : "ms"}
            >
              {p.local}
            </div>
            <div className="copy">
              <div className="muted">
                {p.area} · {p.category}{" "}
              </div>
              <h2>
                {p.name} <span>{p.zh}</span>
              </h2>
              {tier(p)}
              {!p.stats.qualified && (
                <p>
                  This spot needs at least 3 accounts across 2 discussions in
                  the last 90 days to enter the rankings.
                </p>
              )}
              <h4>What to order</h4>
              <strong>
                {p.dish} · {p.local}
              </strong>
              <p>{p.note}</p>
              <h4>Ordering tip</h4>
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
