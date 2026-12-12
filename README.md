# Pocket List by Weng Kitt

Weng Kitt’s public food and drink journal. Only personal visits belong here. The homepage reads Neon on each request. Share a filtered URL or a single place. Favourites are Weng Kitt’s picks. No public writes or expiration.

## Record a visit

1. Start with the place and orders Weng Kitt supplies. Verify the exact branch, address, coordinates and local spelling against a current official page or reliable map listing. Ask if the branch is ambiguous. Link the source. Include hours, prices with currency and specialties only when supported.
2. Keep the personal note, favourite and verdicts faithful to Weng Kitt. Omit anything unknown, including the date. Never attribute public reviews to him. Use his photos if supplied.
3. Reuse the existing branch ID for a revisit. Use a new visit ID each time. Save JSON in the ignored work directory. The following fictional example shows the format.

```json
{
  "place": {
    "id": "example-cafe-ipoh",
    "name": "Example Café",
    "country": "Malaysia",
    "city": "Ipoh",
    "address": "Example Street",
    "lat": 4.6,
    "lng": 101.09,
    "category": "Café",
    "source": "https://example.com/"
  },
  "visit": {
    "id": "example-cafe-ipoh-001",
    "orders": [{"name": "Milk tea", "verdict": "Must try"}]
  }
}
```

Optional place fields are localName, area, hours, price and specialty. Optional visit fields are visited (YYYY-MM-DD), favourite (boolean) and note. Each order can include a photo (HTTPS or deployed /photos/ path) and a verdict of “Must try”, “Worth trying”, “It's okay” or “Would skip”.

4. Preview with `pnpm run visit work/visit.json`. Review the normalized record. When asked to publish, run `pnpm run visit work/visit.json --apply`. This refreshes supplied venue facts and inserts the visit atomically. Duplicate visit IDs abort the transaction. Check the returned place link and its map pin. Local photos need a site deployment.

## Development

Use pnpm 12.29.0 and `pnpm install --frozen-lockfile`. Set DATABASE_URL and DATABASE_URL_UNPOOLED in .env.local. Use a read-only pooled URL in production and a writable pooled URL for local publishing. Apply migrations with `pnpm run db:migrate` using the direct URL. Run `pnpm run dev` and visit http://localhost:3000.

Run `pnpm run build` then `pnpm test` with Chromium installed or CHROMIUM_PATH set. The test server simulates Neon responses in memory. The old Penang research scripts and empty legacy tables are retained for compatibility. Leave monthly discovery paused.
