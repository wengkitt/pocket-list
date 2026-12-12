// Only loaded by the Playwright server. Intercept Neon before any network I/O.
const original = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url).endsWith("/sql")) return original(url, init);
  const place = [
    "test-cafe",
    "Test Café",
    "茶室",
    "Malaysia",
    "Ipoh",
    null,
    "Example Street",
    "Café",
    4.6,
    101.09,
    "https://example.com",
    null,
    null,
    null,
  ];
  const rows = [
    ...["Milk tea", "Toast"].map((name, i) => [
      ...place,
      String(i),
      place[0],
      "2026-01-0" + (2 - i),
      "2026-01-02 00:00:00+00",
      JSON.stringify([{ name, verdict: "Must try" }]),
      "My note",
      i ? "f" : "t",
    ]),
    [
      "test-bakery",
      "Bakery",
      null,
      "Japan",
      "Tokyo",
      null,
      "Test Street",
      "Bakery",
      35,
      139,
      "https://example.com",
      null,
      null,
      null,
      "3",
      "test-bakery",
      null,
      "2026-01-01 00:00:00+00",
      '[{"name":"Bread"}]',
      null,
      "f",
    ],
  ];
  return Response.json({
    fields: rows[0].map((_, i) => ({
      name: String(i),
      dataTypeID: i === 20 ? 16 : 25,
    })),
    rows,
    rowCount: rows.length,
    command: "SELECT",
  });
};
