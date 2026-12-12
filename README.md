# Unhyped

A login-free Hong Kong food guide. Run `npm ci` and `npm run dev`, then open http://localhost:3000. The guide requires a working Neon connection. The map needs internet access for OpenStreetMap tiles, and favourites stay in this browser.

## Neon

Create a free Neon database and put its pooled connection string in DATABASE_URL and direct connection string in DATABASE_URL_UNPOOLED (for migrations) in .env.local (see .env.example). Keep that file private. Run only `npm run db:migrate` against an empty project database. Do not seed the production catalogue. Restart the development server or rebuild for production. After schema changes run `npm run db:generate` and review the migration before applying it.

The server reads Neon when configured, on each page request. Missing credentials or a database error show an unavailable message. Production needs only a read-only DATABASE_URL. No visitor writes go to Neon. Check hosting and map usage limits before going public.

## Content

The harbour banner is AI-generated. Discovered venues have typographic dish covers. Only venues meeting the Threads evidence threshold are visible. Verify current addresses and opening times before travelling.

## Verification

Run `npm run build`, `npx playwright install chromium`, then `npm test`. Set CHROMIUM_PATH to use an existing browser executable. The browser tests support both empty and populated guides.

## Threads research

The guide works without Threads credentials. Visitors can search Threads from a restaurant page. The API collection tool runs manually on a Mac with Swift command line tools. It never sends post text to an external model.

1. Run `npm run threads -- demo` for synthetic examples and `npm run test:research` for offline pipeline tests.
2. For live collection, verify that Meta permits the intended analysis and publication. Configure a Threads application with threads_basic and approved threads_keyword_search access. See [Meta keyword search](https://developers.facebook.com/documentation/threads/keyword-search). Set THREADS_ACCESS_TOKEN in .env.local only. Before approval the API only searches the signed-in account's posts.
3. Run `npm run threads -- collect` to request one recent page per keyword (five searches of up to 25 results each). The tool matches the nine known restaurants and removes duplicate posts. It does not retrieve complete reply trees. Review files under work/ contain links, dates, IDs and suggestions, without raw post text. Delete local batches when no longer needed.
4. Open each source and verify the branch, context, first-hand experience and potential sponsorship. Skip questions, suspected promotions, reposts and uncertain matches. The English macOS sentiment model and Chinese phrase rules can be wrong. The score describes language sentiment only. Multiple matches require individual review. Flagged entries are blocked.
5. For each eligible opinion, write your own summary (up to 220 characters), set verdict to positive, negative, mixed or comparison, and set approved to true. Keep source fields unchanged. Run `npm run threads -- publish work/threads-<timestamp>.json` with the generated filename. This inserts approved summaries and attribution into Neon. Existing IDs are skipped. Reload the guide to view the new findings. Remove obsolete rows from reviewed_opinions if a source disappears.

### Private Threads research notes

Use `npm run threads -- import work/notes.json` to stage original notes for review. The input is a JSON array. Each note needs a known restaurantId from db/places.ts, url (the specific post or reply permalink), discussion (parent post permalink for a reply), posted (YYYY-MM-DD), suggestion (positive, mixed, negative or unclear), flagged (boolean for promotional signals), and summary (an original paraphrase up to 220 characters). Skip uncertain dates or branches. Never store credentials, session cookies, or full conversations in notes. The command does not fetch pages, write to Neon or publish. It produces a private batch for the same review process above.

### Monthly discovery

Research runs on the first day of each month at 10 am Hong Kong time. Run `npm run threads -- window` for the inclusive previous calendar month. Verify both parent and reply dates. Import and publication each enforce this window on the source date. Published reviews remain visible for 90 Hong Kong calendar days including the original posting day. Use each reply’s own date. Expired reviews disappear immediately from the guide. The same monthly automation runs `npm run db:cleanup -- --apply` before research and verifies with `npm run db:cleanup` (read-only). Only valid expired dates in reviewed_opinions are deleted. Local notes and restaurant records are unaffected. If a run is missed, deletion waits for the next successful run.

Start with `npm run threads -- catalogue` to see all Neon branches including pending discoveries. An empty database with migrations applied is supported.  Never run the seed command as part of discovery.

Search broadly for dishes and neighbourhoods before checking specific venues, including dissent and complaints. Match English and Chinese names, aliases, exact branches and street addresses to the catalogue. Only register a venue with a qualifying dated Threads finding. Verify venue facts using an official restaurant or map listing. Keep uncertain identities out. Use a private JSON array in work/venues-YYYYMMDD.json. Each object requires these fields:

- id (stable lowercase slug with branch, e.g. name-jordan), name, zh (Chinese name), aliases (array of other spellings), area, street, lat and lng (numbers for the actual branch), category, dish and local (Chinese dish name).
- source (HTTPS venue facts link), note (factual dish description), tip (neutral ordering information), verified (boolean true only after verification). Do not transfer third-party reviews into these fields.
- Register with `npm run threads -- register work/venues-YYYYMMDD.json` and recheck the catalogue. Resolve duplicates before continuing. Follow the notes workflow above for all reviews. Always include the parent discussion permalink for a reply. The database stores candidate findings before they qualify for public display.

The three-account minimum also requires at least two different parent discussions. One latest opinion per Threads handle contributes to ordering. A handle is not proof of independence. Ranking uses (positive minus negative accounts) divided by (total accounts plus two), then account count. Mixed and comparison opinions are neutral. Emerging means 3–5 accounts, established 6–14 and frequently discussed 15+. Newly discovered branches disappear from the guide if evidence falls below the thresholds, and become eligible again automatically.
