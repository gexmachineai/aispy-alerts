# Mission Tracker

Private, single-user organizer for fern. It is a Cloudflare Worker with its own D1 database, separate from `worker/` (aispyalerts-api / the GEX board). The page is a vanilla HTML/JS app: iPad-first, touch-friendly, dark and light.

No day history is seeded. The first request writes the mission, verse, pillars, timeline, location, and project areas. Day records start empty.

## Auth

| Surface | Auth |
| --- | --- |
| HTML app | HTTP Basic, user `fern`, password `MT_PASSWORD` |
| JSON API | `Authorization: Bearer <MT_API_KEY>` or the same Basic auth |

Comparisons are constant-time. Secrets are Worker secrets, not in the repo. Responses send `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`. The page has a matching robots meta tag.

The app and API are at the root: `/` and `/api/...`. A request with no valid Basic auth (or, for the API, no valid Bearer token) gets `401` and `WWW-Authenticate: Basic realm="Mission Tracker"`. The HTML page and JSON are not sent until that check passes.

If `MT_SLUG` is set, the same app and API are also available at `/m/<MT_SLUG>/` and `/m/<MT_SLUG>/api/...`. `/m/<MT_SLUG>` redirects to `/m/<MT_SLUG>/`. Any other `/m/<segment>/` returns 404. The slug is one URL segment: letters, digits, `_`, `-`.

```bash
export BASE="https://mission-tracker.<account>.workers.dev"
# The slug path still works when MT_SLUG is set:
# export BASE="https://mission-tracker.<account>.workers.dev/m/$MT_SLUG"
```

The page calls `/api/...` when it was opened at `/`, and `/m/<slug>/api/...` when it was opened under the slug. Basic auth from the page load covers those fetches.

## Endpoints

Dates are `YYYY-MM-DD` civil days in America/New_York. Completion percentage is stored when the day is written, against the habits active at that moment. Deleting a habit later does not rewrite older days.

### `GET /api/state`

Full config, reviews (up to 200), a light all-time history of `{date, pct}` (up to 5000 days), and full day records for a range.

With no query, the range is January 1 through December 31 of the current Eastern year. `from` and `to` must be passed together. The span can be at most 366 days.

```bash
curl -sS -u "fern:$MT_PASSWORD" "$BASE/api/state"
curl -sS -H "Authorization: Bearer $MT_API_KEY" \
  "$BASE/api/state?from=2026-12-01&to=2026-12-10"
```

```json
{
  "ok": true,
  "today": "2026-12-10",
  "range": { "from": "2026-12-01", "to": "2026-12-10" },
  "config": {},
  "days": [],
  "history": [{ "date": "2026-12-09", "pct": 80 }],
  "reviews": []
}
```

### `GET /api/day/:date`

One day. If nothing has been saved, `empty` is true and `completion_pct` is null. This does not create a row.

```bash
curl -sS -u "fern:$MT_PASSWORD" "$BASE/api/day/2026-12-10"
```

### `POST /api/checkin`

Merges into that day. `date` defaults to today in America/New_York. Send only the fields you want to change.

```json
{
  "date": "2026-12-10",
  "checks": { "wake": true, "prayer": false },
  "top3": ["Prayer before the phone", "Walk outside", "Read"],
  "top3_done": [true, false, false],
  "reflection": { "saw_god": "Quiet morning.", "fell_short": "Picked up the phone first." },
  "note": ""
}
```

- `checks`: habit id to `true` or `false`. Unknown ids that match the id rules are stored but do not count. The percentage uses the current habit list.
- `top3`: up to 3 lines, each at most 200 characters. Empty lines are allowed.
- `top3_done`: booleans, same length as `top3` after this request.
- `reflection.saw_god` and `reflection.fell_short`: up to 4000 characters each.
- `note`: up to 4000 characters.

```bash
curl -sS -u "fern:$MT_PASSWORD" -X POST "$BASE/api/checkin" \
  -H "Content-Type: application/json" \
  -d '{"checks":{"wake":true,"prayer":true}}'

curl -sS -H "Authorization: Bearer $MT_API_KEY" -X POST "$BASE/api/checkin" \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-12-09","reflection":{"saw_god":"A steady afternoon.","fell_short":""}}'
```

Success: `{ "ok": true, "day": { ... } }`. The day includes `completion_pct`, `habit_done`, `habit_total`, and `scored` (the habit ids used for that percentage).

### `POST /api/config` and `PATCH /api/config`

Partial update. Any of these keys replace that part of the config: `mission`, `verse`, `location`, `timeline`, `pillars`, `projects`, `objectives`. Arrays are replaced whole, so reorder by sending the new order. Ids are required on every item you keep (`^[a-z][a-z0-9-]{0,31}$`) so a rename does not orphan old checkmarks.

```bash
curl -sS -u "fern:$MT_PASSWORD" -X POST "$BASE/api/config" \
  -H "Content-Type: application/json" \
  -d '{"location":{"name":"Ponte Vedra Beach, FL","lat":30.2394,"lon":-81.3856}}'

curl -sS -H "Authorization: Bearer $MT_API_KEY" -X PATCH "$BASE/api/config" \
  -H "Content-Type: application/json" \
  -d '{"mission":"To be faithful to Christ in the small things every day."}'
```

`verse` is `{ "reference", "text" }`. `text` may be empty. `location.lat` is -90..90 and `location.lon` is -180..180. Timeline marks are `{ "id", "label", "time": "HH:MM" | null, "solar": null | "sunrise" | "sunset" }`. At most one sunrise and one sunset. Objectives are `{ id, pillar_id, text, done }`.

Projects are areas, each with `projects[]`. A project is `{ id, name, actions }` plus optional roadmap fields. Send the whole `projects` array on `PATCH /api/config` (other config keys can be omitted). Checking an action does not change the daily percentage.

`actions` are the current-session checklist: `{ id, text, done, hint?, owner? }`. `hint` and `owner` are omitted when empty, so a legacy action `{ id, text, done }` still round-trips.

Optional project fields, also omitted when empty:

- `phase`, `subtitle`, `target`, `session_note` — header line, subtitle, target chip, and the session note.
- `steps` — ordered roadmap, stored by `num`. Each step is `{ id, num, title, detail?, status }` where `status` is `todo`, `in_progress`, or `done`, and `num` is a unique integer from 1 to 999.
- `items` — open items and decisions: `{ id, title, detail?, kind, group, step_id?, owner?, done }`. `kind` is `task`, `decision`, `fix`, or `question`. `group` is `before_beta`, `before_launch`, `after_launch`, or `general`. A non-empty `step_id` must match a step on that project.
- `changes` — `{ id, date, text }` with `date` as `YYYY-MM-DD`.
- `ideas` — `{ id, text, type, context, created_at?, archived? }`. `type` is `idea`, `feature`, `tweak`, or `bug`. `context` is `General`, `Current session`, `Roadmap`, `Open items`, or `Watch-outs` (default `General`). `created_at` is an ISO timestamp when present. `archived: true` hides an idea until it is restored.

Caps per project: 24 steps, 40 actions, 50 items, 40 changes, 50 ideas. Text caps are enforced in validation (for example idea text 2000, item detail 800, step title 80). Ids stay `^[a-z][a-z0-9-]{0,31}$`.

### `POST /api/review`

Upserts the Sunday review. `week_of` must be a Sunday. The text fields may be empty and are capped at 4000 characters. Reviews come back on `GET /api/state`.

```bash
curl -sS -u "fern:$MT_PASSWORD" -X POST "$BASE/api/review" \
  -H "Content-Type: application/json" \
  -d '{"week_of":"2026-12-06","wins":"Showed up for prayer.","slipped":"Scrolled before the work block.","next_focus":"Phone stays in the other room until Scripture is read."}'
```

### Errors

`{ "ok": false, "error": "..." }` with 400 for bad input, 401 for auth, 404 for unknown paths, 405 for the wrong method, 413 when the body is over 256KB, 500 when the database is missing or the write fails. Secrets are not logged.

## Views

One page, no build step.

- **Today** — checklist by pillar, completion dial, Top 3, “Where I saw God today”, “Where I fell short”, a note, and a date switcher. Taps save immediately. Text saves shortly after you pause typing.
- **Rhythm** — the day’s timeline in Eastern Time, with sunrise and sunset from the NOAA solar calculator for the saved location. Presets: Athens, GA and Ponte Vedra Beach, FL.
- **Month** — habit-by-day grid, per-habit and overall consistency, and a trend line. Days with no record count as zero. Future days are closed.
- **Compound** — current streak, longest streak, days faithful (80% or more), a year heatmap, and 90-day objectives per pillar. The streak includes today when today is at 80%; otherwise it ends yesterday, so an unfinished today does not wipe the run.
- **Projects** — Trading, Real estate, and Grok Bot consulting to start, plus areas you add. Each project shows a short progress summary and opens into a roadmap, a current-session checklist with owner tags, open items with kind filters, collapsed Done and Recent changes drawers, and an idea bank. A floating “+ Note idea” button saves an idea onto that project. Checks there do not change today’s percentage.
- **Sunday** — wins, what slipped, next week’s focus, and earlier reviews.
- **Settings** — mission, verse, pillars, habits, and the timeline.

## Deploy

Do this from `mission-tracker/` on your machine. This repo does not deploy the worker.

```bash
cd mission-tracker
npm install
npx wrangler login

# Create the D1 database
npx wrangler d1 create mission-tracker
# Copy the database_id into wrangler.toml, replacing REPLACE_ME

# Apply schema
npx wrangler d1 execute mission-tracker --remote --file=./schema.sql

# Secrets. MT_SLUG is optional.
npx wrangler secret put MT_PASSWORD
npx wrangler secret put MT_API_KEY
npx wrangler secret put MT_SLUG

npx wrangler deploy
```

Generate the secrets locally, for example `openssl rand -base64 32`. Do not put them in `wrangler.toml`, `.dev.vars` committed to git, or the page.

Check the bundle without deploying:

```bash
npx wrangler deploy --dry-run
```

## Local

```bash
cp .dev.vars.example .dev.vars
# edit MT_PASSWORD and MT_API_KEY
npm run db:migrate:local
npm run dev
```

`.dev.vars`, `.wrangler/`, and key files are gitignored.

Open the printed URL and sign in as `fern`. With `MT_SLUG` set, `/` and `/m/<slug>/` both serve the app.

## Tests

```bash
npm test
```

`node --test` covers Eastern dates, completion rounding, streaks, the NOAA sun times, config/check-in validation, root auth, and the slug path.
