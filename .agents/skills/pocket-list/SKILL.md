---
name: pocket-list
description: Turn Weng Kitt’s first-hand meal or drink notes, photos and receipts into verified Pocket List visits. Use for casual reports of what he had at a venue, repeat visits, drafts and publication requests. Skip general food recommendations and site development.
---

# Pocket List by Weng Kitt

Work from the repository root. Use the “Record a visit” section of [README.md](../../../README.md) for the JSON example, optional fields and allowed verdicts. The existing [visit CLI](../../../db/record.ts) handles validation and publication.

## Identify the visit

- Group dishes and drinks from the same stop into one visit. Keep distinct visits separate. Check prior messages for corrections and distinguish real visits from examples or plans.
- Search the web using the venue, locality and local spelling. Match the exact branch to a current official page or reliable map listing. Verify the address and pin together. Save a direct HTTPS source. If a required fact remains uncertain, ask one focused question, such as which branch or for a map link. Omit uncertain optional details.
- Preserve Weng Kitt’s voice. Keep his actual spending in the visit note and a verified typical price in the place details. Use only his stated opinions. Leave an ambiguous rating in prose and reserve favourite for an explicit pick. Resolve relative dates against the original message and visit location when clear.
- Use only photos intended for public sharing. Keep receipts and private details out of the public record. Check that photo URLs work on the target site.

## Prepare and publish

1. Check existing places and visits using a read-only Neon query through the project connection before writing. Match by address and coordinates as well as name. Reuse the branch ID and consistent category for a return visit. Check date, orders and notes for duplicates. The CLI updates shared venue facts on a matching place ID, so never reuse one across branches.
2. Choose a stable lowercase hyphenated visit ID. Save one JSON file per visit under ignored `work/`. Run `pnpm run visit work/<visit-id>.json` with the actual filename and compare the preview to the report and sources.
3. Check publication intent immediately before writing. An instruction to add a visit to the public list or publish it is sufficient. Honour existing authorization for the visit. For a casual note without publication authorization, prepare the draft and ask whether to publish. Stop at preview for draft-only requests.
4. Publish the reviewed file with `pnpm run visit work/<visit-id>.json --apply`. If the result is uncertain or the ID exists, read back that ID before any retry. Never change IDs to bypass a conflict. For multiple stops, track each outcome separately.
5. Verify the saved visit, then check the returned `/?place=<place-id>` link and map pin on the deployed site when available. Report the orders, source link and publication status briefly. Distinguish a confirmed database write from a verified public page. Flag any missing deployment or photo. Publishing a visit requires no code changes.
