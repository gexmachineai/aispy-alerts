import { SEED } from "./seed.js";
import { emptyDay, habitIdsOf, mergeCheckin, LIMITS } from "./logic.js";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    body TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS days (
    date TEXT PRIMARY KEY,
    checks TEXT NOT NULL DEFAULT '{}',
    top3 TEXT NOT NULL DEFAULT '[]',
    top3_done TEXT NOT NULL DEFAULT '[]',
    reflection TEXT NOT NULL DEFAULT '{}',
    note TEXT NOT NULL DEFAULT '',
    completion_pct INTEGER NOT NULL DEFAULT 0,
    habit_total INTEGER NOT NULL DEFAULT 0,
    habit_done INTEGER NOT NULL DEFAULT 0,
    scored TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    week_of TEXT PRIMARY KEY,
    wins TEXT NOT NULL DEFAULT '',
    slipped TEXT NOT NULL DEFAULT '',
    next_focus TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  )`,
];

let ready = null;

export function ensureReady(env) {
  if (!env.DB) {
    const err = new Error("Database is not configured");
    err.status = 500;
    err.publicMessage = "Database is not configured";
    throw err;
  }
  if (!ready) {
    ready = env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql))).catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

function parseJSON(s, fallback) {
  try {
    const v = JSON.parse(s);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

function nowIso() {
  return new Date().toISOString();
}

export function rowToDay(row) {
  if (!row) return null;
  const reflection = parseJSON(row.reflection, {});
  return {
    date: row.date,
    checks: parseJSON(row.checks, {}),
    top3: parseJSON(row.top3, []),
    top3_done: parseJSON(row.top3_done, []),
    reflection: {
      saw_god: typeof reflection.saw_god === "string" ? reflection.saw_god : "",
      fell_short: typeof reflection.fell_short === "string" ? reflection.fell_short : "",
    },
    note: typeof row.note === "string" ? row.note : "",
    completion_pct: row.completion_pct,
    habit_total: row.habit_total,
    habit_done: row.habit_done,
    scored: parseJSON(row.scored, []),
    empty: false,
  };
}

export async function loadConfig(env) {
  await ensureReady(env);
  let row = await env.DB.prepare("SELECT body FROM config WHERE id = 1").first();
  if (!row) {
    await env.DB.prepare(
      "INSERT INTO config (id, body, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO NOTHING"
    ).bind(JSON.stringify(SEED), nowIso()).run();
    row = await env.DB.prepare("SELECT body FROM config WHERE id = 1").first();
  }
  return JSON.parse(row.body);
}

export async function saveConfig(env, config) {
  await ensureReady(env);
  await env.DB.prepare(
    "INSERT INTO config (id, body, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at"
  ).bind(JSON.stringify(config), nowIso()).run();
  return config;
}

export async function getState(env, from, to) {
  await ensureReady(env);
  const config = await loadConfig(env);
  const daysQ = await env.DB.prepare(
    "SELECT * FROM days WHERE date >= ? AND date <= ? ORDER BY date"
  ).bind(from, to).all();
  const histQ = await env.DB.prepare(
    "SELECT date, completion_pct AS pct FROM days ORDER BY date DESC LIMIT ?"
  ).bind(LIMITS.historyRows).all();
  const revQ = await env.DB.prepare(
    "SELECT week_of, wins, slipped, next_focus, updated_at FROM reviews ORDER BY week_of DESC LIMIT ?"
  ).bind(LIMITS.reviewRows).all();
  const history = (histQ.results || []).map((r) => ({ date: r.date, pct: r.pct }));
  history.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return {
    config,
    days: (daysQ.results || []).map(rowToDay),
    history,
    reviews: (revQ.results || []).map((r) => ({
      week_of: r.week_of,
      wins: r.wins,
      slipped: r.slipped,
      next_focus: r.next_focus,
      updated_at: r.updated_at,
    })),
  };
}

export async function getDay(env, date) {
  await ensureReady(env);
  const row = await env.DB.prepare("SELECT * FROM days WHERE date = ?").bind(date).first();
  return row ? rowToDay(row) : emptyDay(date);
}

export async function saveCheckin(env, date, patch) {
  await ensureReady(env);
  const config = await loadConfig(env);
  const existing = await getDay(env, date);
  const merged = mergeCheckin(existing.empty ? emptyDay(date) : existing, patch, habitIdsOf(config));
  if (!merged.ok) return merged;
  const day = { date, ...merged.day };
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO days (date, checks, top3, top3_done, reflection, note, completion_pct, habit_total, habit_done, scored, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       checks = excluded.checks,
       top3 = excluded.top3,
       top3_done = excluded.top3_done,
       reflection = excluded.reflection,
       note = excluded.note,
       completion_pct = excluded.completion_pct,
       habit_total = excluded.habit_total,
       habit_done = excluded.habit_done,
       scored = excluded.scored,
       updated_at = excluded.updated_at`
  ).bind(
    date,
    JSON.stringify(day.checks),
    JSON.stringify(day.top3),
    JSON.stringify(day.top3_done),
    JSON.stringify(day.reflection),
    day.note,
    day.completion_pct,
    day.habit_total,
    day.habit_done,
    JSON.stringify(day.scored),
    ts
  ).run();
  return { ok: true, day };
}

export async function saveReview(env, review) {
  await ensureReady(env);
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO reviews (week_of, wins, slipped, next_focus, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(week_of) DO UPDATE SET
       wins = excluded.wins,
       slipped = excluded.slipped,
       next_focus = excluded.next_focus,
       updated_at = excluded.updated_at`
  ).bind(review.week_of, review.wins, review.slipped, review.next_focus, ts).run();
  return { ...review, updated_at: ts };
}
