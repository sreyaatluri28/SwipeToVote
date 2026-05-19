# Street Bites

**Theme:** *Would you try this street food?* — a mobile swipe-to-vote app where you rate dishes from around the world, then see how everyone else voted.

I built this for the AI-Assisted Coding Challenge. The idea was simple: Tinder-style cards, but for tacos, ramen, and late-night döner instead of dating profiles. Swipe right if you’d try it, left if you’d pass. Every vote hits a real backend so results reflect the whole room, not just your browser.

---

## Install & run

You’ll need **Node.js 18+** and npm.

**1. Clone and install dependencies**

```bash
cd Sreya
npm install
npm run install:all
```

**2. Seed the data (first time only)**

The repo includes `server/data/seed-items.json` (125 dishes). If that file is missing, generate it first:

```bash
node server/scripts/generate-seed.mjs
npm run seed
```

`npm run seed` writes votes and items into `server/data/store.json` (created locally, gitignored).

**3. Start dev servers**

```bash
npm run dev
```

- Frontend: **http://localhost:5173**
- API: **http://localhost:3001** (proxied from Vite as `/api`)

On a phone, use your machine’s LAN IP (e.g. `http://192.168.x.x:5173`) with the same Wi‑Fi. Touch swipes work on mobile; mouse drag works on desktop for testing.

**Production build (single port)**

```bash
npm run build
NODE_ENV=production npm run start
```

Open **http://localhost:3001** — Express serves the API and the built React app.

---

## How it’s built (architecture)

The app is a small **monorepo**: `client/` (React) and `server/` (Express). I kept the stack boring on purpose so I could spend time on gestures and polish instead of fighting tooling.

### Frontend (`client/`)

- **React 19 + Vite + TypeScript**
- Mobile-first layout capped at **390×844** (iPhone-class viewport)
- Custom swipe physics in `hooks/useSwipeGesture.ts` (velocity-based flicks, tilt, green/red feedback)
- `sessionStorage` holds an anonymous session UUID only — not the vote ledger

### Backend (`server/`)

- **Express** with JSON body parsing and basic validation on every write
- **Persistence:** `server/data/store.json` with atomic write-via-rename (write temp file, then rename). I originally tried SQLite (`better-sqlite3`), but native builds failed on Node 25 on my Mac, so I switched to a file store that still satisfies “server is source of truth.”
- **Dedup:** at most one vote per `(sessionId, itemId)`. Posting the same choice again is a no-op; changing your mind updates the existing row instead of adding a second count.

### API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/items` | All dishes (id, label, description, imageUrl) |
| `POST` | `/api/vote` | Body: `{ itemId, choice, sessionId }` — `choice` is `"yes"` or `"no"` |
| `GET` | `/api/results?sessionId=` | Aggregated yes/no per item + your votes if session provided |
| `DELETE` | `/api/vote/last?sessionId=` | Undo your most recent vote (stretch) |
| `GET` | `/api/session/:sessionId/progress` | How many you’ve voted vs total |
| `GET` | `/api/health` | Quick sanity check |

### Data seeding

- **125 items** in `server/data/seed-items.json` — name, short description, stable image URL per dish
- Images use [picsum.photos](https://picsum.photos) with a per-dish seed (stock placeholders, no photos of real people)
- `server/scripts/generate-seed.mjs` can regenerate the JSON if you want to edit the dish list

### Project layout

```
├── client/                 # React UI, Vite, components, hooks
├── server/
│   ├── src/                # Express app, routes, JSON store
│   ├── data/               # seed-items.json (committed), store.json (local)
│   └── scripts/            # generate-seed.mjs
├── README.md               # you are here
├── AI_NOTES.md             # AI collaboration reflection (required write-up)
└── package.json            # root scripts: dev, seed, build
```

---

## Requirements checklist

### Core (must have)

| # | Requirement | Done? | Notes |
|---|-------------|-------|-------|
| 1 | Theme documented in README | Yes | Street food / “would you try it?” |
| 2 | 100+ items with image + label + description | Yes | **125** items in seed file |
| 3 | Swipe-card UI (right = yes, left = no) + buttons | Yes | Drag or tap ✕ / ♥ |
| 3a | Visual feedback (tilt, colors, threshold) | Yes | Stamps, tints, pips, threshold bar |
| 3b | Smooth transition to next card | Yes | Fly-out animation then next card |
| 4 | Results view (pull-down + tab) | Yes | Pull indicator + Results / Matches tabs |
| 4a | Aggregate yes/no for all users | Yes | From server store |
| 4b | Sort or filter results | Yes | Chips: most loved, passed, divisive, most voted; hide unvoted |
| 5 | Backend persistence (not localStorage as SoT) | Yes | `store.json` on server; session id only in sessionStorage |
| 6 | End-of-deck state | Yes | Completion screen + link to results |

### Stretch (nice to have)

| # | Feature | Done? | Notes |
|---|---------|-------|-------|
| 7 | Anonymous session ID | Yes | UUID in `sessionStorage` |
| 8 | Undo last swipe | Yes | Footer button + `DELETE /api/vote/last` |
| 9 | Matches view | Yes | Your “yes” + crowd ≥ 60% yes rate |
| 10 | Live-ish results updates | Yes | Poll every 8s on results/matches screens |
| 11 | Admin / seed tools | Partial | `generate-seed.mjs` + `npm run seed` (no admin UI) |
| 12 | Basic analytics | No | Not implemented |

---

## Trade-offs I’d mention in a review

- **JSON file vs database:** Good enough for a demo and easy to inspect, but concurrent writes from many users could race. For production I’d use Postgres or SQLite with proper transactions.
- **Placeholder images:** Fast and legal for a school project; a real product would use licensed food photography.
- **Optimistic UI:** The client bumps counts immediately after a vote; a refresh pulls authoritative numbers from the server.

---

## Known issues

- **Images need network** on first view (picsum.photos). If a URL fails, the card shows a fallback emoji instead of a broken image.
- **Fresh clone:** run `npm run seed` once before voting, or `/api/items` will be empty.
- **Node version:** If you try SQLite later, `better-sqlite3` may fail to compile on very new Node versions — that’s why this repo uses the JSON store.
- **Pull-to-results** is intentionally sensitive at the top of the screen so it doesn’t fight horizontal swipes; the Results tab is the more reliable path.

---

## Demo script (~2 minutes)

1. Open the app, swipe **right** on one dish and **left** on another — point out tilt, green/red tint, and progress ring.
2. Tap **Results**, sort by **Most loved**, show percentages and vote counts.
3. Tap **Matches** after you’ve liked a few items.
4. Use **Undo last swipe**, then vote again to show dedup still works.
5. Open an **incognito** window, vote differently on the same dish, refresh Results — crowd totals change.

---

## AI usage

This project was built with AI assistance as required by the assignment. For the honest write-up (what worked, what I fixed, what I verified myself), see **[AI_NOTES.md](./AI_NOTES.md)**.

---

## Scripts reference

| Command | What it does |
|---------|----------------|
| `npm run dev` | Starts API (:3001) and Vite (:5173) together |
| `npm run seed` | Loads `seed-items.json` into `store.json` |
| `npm run build` | Production build of the React client |
| `npm run start` | Runs API (+ static client in production mode) |
