# Unhyped

A login-free Hong Kong food guide. Run `npm ci` and `npm run dev`, then open http://localhost:3000. The bundled guide works without credentials. The map needs internet access for OpenStreetMap tiles, and favourites stay in this browser.

## Neon

Create a free Neon database and put its pooled connection string in DATABASE_URL and direct connection string in DATABASE_URL_UNPOOLED (for migrations) in .env.local (see .env.example). Keep that file private. Run `npm run db:migrate` and `npm run db:seed` against an empty project database. Seeding skips existing IDs. Restart the development server or rebuild for production. After schema changes run `npm run db:generate` and review the migration before applying it.

The server reads Neon when configured, with hourly page revalidation in production. Missing credentials, no rows or a database error fall back to db/places.ts. No visitor writes go to Neon. Check hosting and map usage limits before going public.

## Content

Nine editorial picks with linked listings, approximate map pins and AI-generated illustrations. The tips are editorial suggestions. No Threads data, ratings, sponsorship detection or automated collection are enabled. Verify current addresses and opening times before travelling.

## Verification

Run `npm run build`, `npx playwright install chromium`, then `npm test`. Set CHROMIUM_PATH to use an existing browser executable. The tests assume the bundled guide or an equivalent seed.
