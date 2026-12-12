# Unhyped

A login-free Hong Kong food guide. Run `npm ci` and `npm run dev`, then open http://localhost:3000. The bundled guide works without credentials. The map needs internet access for OpenStreetMap tiles, and favourites stay in this browser.

## Neon

Create a free Neon database and put its pooled connection string in DATABASE_URL and direct connection string in DATABASE_URL_UNPOOLED (for migrations) in .env.local (see .env.example). Keep that file private. Run `npm run db:migrate` and `npm run db:seed` against an empty project database. Seeding skips existing IDs. Restart the development server or rebuild for production. After schema changes run `npm run db:generate` and review the migration before applying it.

The server reads Neon when configured, with hourly page revalidation in production. Missing credentials, no rows or a database error fall back to db/places.ts. No visitor writes go to Neon. Check hosting and map usage limits before going public.

## Content

Nine editorial picks with linked listings, approximate map pins and AI-generated illustrations. The tips are editorial suggestions. No Threads data, ratings, sponsorship detection or automated collection are enabled. Verify current addresses and opening times before travelling.

## Verification

Run `npm run build`, `npx playwright install chromium`, then `npm test`. Set CHROMIUM_PATH to use an existing browser executable. The tests assume the bundled guide or an equivalent seed.

## Threads research

The guide works without Threads credentials. Visitors can search Threads from a restaurant page. The collection tool runs manually on a Mac with Swift command line tools. It never sends post text to an external model.

1. Run `npm run threads -- demo` for synthetic examples and `npm run test:research` for offline pipeline tests.
2. For live collection, verify that Meta permits the intended analysis and publication. Configure a Threads application with threads_basic and approved threads_keyword_search access. See [Meta keyword search](https://developers.facebook.com/documentation/threads/keyword-search). Set THREADS_ACCESS_TOKEN in .env.local only. Before approval the API only searches the signed-in account's posts.
3. Run `npm run threads -- collect` to request one recent page per keyword (five searches of up to 25 results each). The tool matches the nine known restaurants and removes duplicate posts. It does not retrieve complete reply trees. Review files under work/ contain links, dates, IDs and suggestions, without raw post text. Delete local batches when no longer needed.
4. Open each source and verify the branch, context, first-hand experience and potential sponsorship. Skip questions, suspected promotions, reposts and uncertain matches. The English macOS sentiment model and Chinese phrase rules can be wrong. The score describes language sentiment only. Multiple matches require individual review. Flagged entries are blocked.
5. For each eligible opinion, write your own summary (up to 220 characters), set verdict to positive, negative or mixed, and set approved to true. Keep source fields unchanged. Run `npm run threads -- publish work/threads-<timestamp>.json` with the generated filename. This inserts approved summaries and attribution into Neon. Existing IDs are skipped. Rebuild or allow the hourly page refresh. Remove obsolete rows from reviewed_opinions if a source disappears.
