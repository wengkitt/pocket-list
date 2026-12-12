import type { restaurants } from "../db/schema";
type Venue = typeof restaurants.$inferSelect;
const normalize = (v: string) =>
  v
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s’'.,-]/g, "");
const names = (p: Venue) =>
  [p.name, p.zh, ...(p.aliases ?? [])].filter(Boolean).map(normalize);
export function additions(input: unknown, existing: Venue[]) {
  if (!Array.isArray(input) || !input.length) throw Error("Invalid venue file");
  const known = [...existing],
    result: Venue[] = [];
  for (const v of input) {
    const {
      id,
      name,
      zh,
      aliases,
      area,
      street,
      lat,
      lng,
      category,
      dish,
      local,
      source,
      note,
      tip,
    } = v;
    if (
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) ||
      typeof id !== "string" ||
      !Array.isArray(aliases) ||
      typeof zh !== "string" ||
      zh.length > 400 ||
      ![
        name,
        area,
        street,
        category,
        dish,
        local,
        source,
        note,
        tip,
        ...aliases,
      ].every((s) => typeof s === "string" && s.trim() && s.length <= 400) ||
      !Number.isFinite(lat) ||
      lat < 5.1 ||
      lat > 5.6 ||
      !Number.isFinite(lng) ||
      lng < 100.16 ||
      lng > 100.57 ||
      !/^https:\/\//.test(source) ||
      !URL.canParse(source) ||
      v.verified !== true
    )
      throw Error("Invalid venue facts");
    const row = {
      id,
      name,
      zh,
      aliases,
      area,
      street,
      lat,
      lng,
      category,
      dish,
      local,
      source,
      note,
      tip,
      photo: -1,
    };
    const keys = names(row);
    const match = known.find(
      (p) =>
        p.id === id ||
        (((normalize(street) === normalize(p.street) &&
          normalize(area) === normalize(p.area)) ||
          Math.hypot(p.lat - lat, p.lng - lng) < 0.0005) &&
          names(p).some((k) => keys.includes(k))),
    );
    if (match) {
      if (
        match.id !== id ||
        normalize(match.street) !== normalize(street) ||
        normalize(match.area) !== normalize(area) ||
        !names(match).some((k) => keys.includes(k))
      )
        throw Error("Invalid duplicate venue or ID conflict. Check catalogue.");
      continue;
    }
    result.push(row);
    known.push(row);
  }
  return result;
}
