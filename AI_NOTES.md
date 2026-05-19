# AI Usage Reflection

## What Cursor / Claude wrote end-to-end

- Initial monorepo scaffolding (`package.json`, server/client configs)
- Express routes, JSON store, and seed generator script
- React swipe card pointer logic, results list UI, and most CSS
- README structure and this reflection template

## Where I pushed back / fixed AI output

**Example:** Early drafts used invalid JSX tags (`<motion>` instead of `<div>`) when generating components — caught by TypeScript/build and replaced with standard elements. The undo flow was also over-engineered inside `SwipeDeck`; final design keeps undo API calls in `App` and uses server `DELETE /vote/last` as source of truth.

## Better / worse than expected

- **Better:** Rapid API + schema design, consistent mobile CSS, and seed data generation for 110 themed items.
- **Worse:** Occasional hallucinated component names and duplicate Georgian bread entries in the seed list — cleaned manually in the generator script.

## Other tools

- **Cursor Agent** — primary implementation and iteration
- **picsum.photos** — royalty-free placeholder images (not AI-generated)

## Human verification performed

- Run `npm run dev`, seed DB, swipe both directions, confirm votes in `/api/results`
- Test undo, empty deck, results sort, and second-session aggregation
- Confirm per-session dedup prevents double-count on repeated POST
