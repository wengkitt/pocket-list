// The guide counts the posting day as day one. Hong Kong uses UTC+8 year-round.
export const reviewDays = 90;
const day = 86400000;
export function reviewWindow(now = Date.now()) {
  const local = now + 8 * 3600000;
  const date = (timestamp: number) =>
    new Date(timestamp).toISOString().slice(0, 10);
  return {
    first: date(local - (reviewDays - 1) * day),
    today: date(local),
    untilMidnight: day - (local % day),
  };
}
function validDate(posted: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(posted)) return false;
  const parsed = Date.parse(posted);
  return (
    Number.isFinite(parsed) &&
    new Date(parsed).toISOString().slice(0, 10) === posted
  );
}

export function isRecent(posted: string, window = reviewWindow()) {
  return posted >= window.first && posted <= window.today && validDate(posted);
}

// Malformed and future dates stay hidden but are never automatically deleted.
export function isExpired(posted: string, window = reviewWindow()) {
  return posted < window.first && validDate(posted);
}

// Research the previous complete month in Hong Kong, including leap days.
export function researchWindow(now = Date.now()) {
  const start = reviewWindow(now).today.slice(0, 7) + "-01";
  const last = new Date(Date.parse(start) - day).toISOString().slice(0, 10);
  return {
    first: last.slice(0, 7) + "-01",
    last,
  };
}
export function inResearchWindow(posted: string, dates = researchWindow()) {
  return posted >= dates.first && posted <= dates.last && validDate(posted);
}
