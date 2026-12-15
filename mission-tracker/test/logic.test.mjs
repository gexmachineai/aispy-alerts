import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  applyConfig,
  daysBetween,
  etDate,
  isSunday,
  mergeCheckin,
  parseDate,
  safeEq,
  scoreDay,
  streakStats,
  sundayOnOrBefore,
  sunTimes,
  tzOffsetHours,
  validateReview,
} from "../src/logic.js";
import { SEED } from "../src/seed.js";
import { basicHeader, routePath, SEC } from "../src/index.js";
import { PAGE_HTML } from "../src/page.js";

test("addDays crosses months, leap day, and years", () => {
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
  assert.equal(addDays("2026-01-31", 1), "2026-02-01");
  assert.equal(addDays("2024-02-28", 1), "2024-02-29");
  assert.equal(addDays("2024-02-28", 2), "2024-03-01");
  assert.equal(addDays("2025-02-28", 1), "2025-03-01");
  assert.equal(daysBetween("2024-01-01", "2024-12-31"), 365);
  assert.equal(daysBetween("2026-12-01", "2026-12-10"), 9);
});

test("parseDate rejects impossible and out-of-range dates", () => {
  assert.equal(parseDate("2026-12-10"), "2026-12-10");
  assert.equal(parseDate("2026-02-31"), null);
  assert.equal(parseDate("1999-01-01"), null);
  assert.equal(parseDate("2026-12-10T00:00:00"), null);
  assert.equal(parseDate("12/10/2026"), null);
});

test("etDate uses America/New_York across EST and EDT", () => {
  assert.equal(etDate(Date.parse("2026-12-10T04:59:00Z")), "2026-12-09");
  assert.equal(etDate(Date.parse("2026-12-10T05:00:00Z")), "2026-12-10");
  assert.equal(etDate(Date.parse("2026-07-10T03:59:00Z")), "2026-07-09");
  assert.equal(etDate(Date.parse("2026-07-10T04:00:00Z")), "2026-07-10");
  assert.equal(tzOffsetHours("2026-01-15"), -5);
  assert.equal(tzOffsetHours("2026-07-15"), -4);
});

test("Sunday helpers use the civil date", () => {
  assert.equal(isSunday("2026-12-06"), true);
  assert.equal(isSunday("2026-12-10"), false);
  assert.equal(sundayOnOrBefore("2026-12-10"), "2026-12-06");
  assert.equal(sundayOnOrBefore("2026-12-06"), "2026-12-06");
});

test("scoreDay rounds against the habit set it is given", () => {
  assert.deepEqual(scoreDay({ a: true, b: false, c: true }, ["a", "b", "c"]), {
    pct: 67,
    done: 2,
    total: 3,
    ids: ["a", "b", "c"],
  });
  assert.equal(scoreDay({ a: true }, ["a", "b", "c", "d"]).pct, 25);
  assert.equal(scoreDay({ a: true, z: true }, ["a"]).pct, 100);
  assert.equal(scoreDay({}, []).pct, 0);
  assert.equal(scoreDay({ a: true }, ["a", "b"]).pct, 50);
});

test("streak ends today when today is at 80%, otherwise yesterday", () => {
  const partial = streakStats({
    "2026-12-08": 90,
    "2026-12-09": 80,
    "2026-12-10": 40,
  }, "2026-12-10");
  assert.equal(partial.current, 2);
  assert.equal(partial.longest, 2);
  assert.equal(partial.faithful, 2);

  const closed = streakStats({
    "2026-12-09": 80,
    "2026-12-10": 80,
  }, "2026-12-10");
  assert.equal(closed.current, 2);
  assert.equal(closed.faithful, 2);

  const openToday = streakStats({ "2026-12-09": 90 }, "2026-12-10");
  assert.equal(openToday.current, 1);
  assert.equal(openToday.longest, 1);

  const gap = streakStats({
    "2026-12-01": 100,
    "2026-12-02": 100,
    "2026-12-04": 100,
    "2026-12-05": 100,
    "2026-12-06": 100,
  }, "2026-12-06");
  assert.equal(gap.longest, 3);
  assert.equal(gap.current, 3);
  assert.equal(gap.faithful, 5);

  const broken = streakStats({ "2026-12-08": 100, "2026-12-10": 0 }, "2026-12-10");
  assert.equal(broken.current, 0);
  assert.equal(broken.longest, 1);
  assert.equal(broken.faithful, 1);
});

test("sun times for Athens follow NOAA and land in Eastern Time", () => {
  const summer = sunTimes("2026-06-21", 33.9519, -83.3576);
  const winter = sunTimes("2026-12-21", 33.9519, -83.3576);
  const beach = sunTimes("2026-12-21", 30.2394, -81.3856);
  assert.equal(summer.sunrise, "6:23 AM");
  assert.equal(summer.sunset, "8:48 PM");
  assert.equal(winter.sunrise, "7:35 AM");
  assert.equal(winter.sunset, "5:28 PM");
  assert.equal(beach.sunrise, "7:18 AM");
  assert.ok(beach.sunriseMin < winter.sunriseMin);
  assert.equal(sunTimes("not-a-date", 33.95, -83.36), null);
});

test("seed config is valid and checkin stores a percentage for that habit set", () => {
  const seeded = applyConfig(null, SEED);
  assert.equal(seeded.ok, true);
  assert.equal(seeded.config.location.name, "Athens, GA");
  assert.equal(seeded.config.location.lat, 33.9519);
  assert.equal(seeded.config.location.lon, -83.3576);
  assert.equal(seeded.config.pillars.length, 6);
  const ids = seeded.config.pillars.flatMap((p) => p.habits.map((h) => h.id));
  assert.equal(ids.length, 12);
  const saved = mergeCheckin(null, { checks: { wake: true, prayer: true } }, ids);
  assert.equal(saved.ok, true);
  assert.equal(saved.day.habit_total, 12);
  assert.equal(saved.day.habit_done, 2);
  assert.equal(saved.day.completion_pct, 17);
  assert.deepEqual(saved.day.scored, ids);
  const again = mergeCheckin(saved.day, { checks: { wake: false } }, ids);
  assert.equal(again.day.habit_done, 1);
  assert.equal(again.day.checks.prayer, true);
});

test("checkin and review validation", () => {
  const bad = mergeCheckin(null, { checks: { wake: "yes" } }, ["wake"]);
  assert.equal(bad.ok, false);
  const empty = mergeCheckin(null, { date: "2026-12-10" }, ["wake"]);
  assert.equal(empty.ok, false);
  const top = mergeCheckin(null, { top3: ["Pray", "Train", "Read"], top3_done: [true, false, false] }, ["wake"]);
  assert.equal(top.ok, true);
  assert.equal(top.day.completion_pct, 0);
  const mismatch = mergeCheckin(null, { top3: ["One"], top3_done: [true, false] }, ["wake"]);
  assert.equal(mismatch.ok, false);
  const review = validateReview({ week_of: "2026-12-10", wins: "Showed up", slipped: "", next_focus: "" });
  assert.equal(review.ok, false);
  const sunday = validateReview({ week_of: "2026-12-06", wins: "Showed up", slipped: "Phone first", next_focus: "Prayer before the screen" });
  assert.equal(sunday.ok, true);
  const moved = applyConfig(SEED, { location: { name: "Ponte Vedra Beach, FL", lat: 30.2394, lon: -81.3856 } });
  assert.equal(moved.ok, true);
  assert.equal(moved.config.mission, SEED.mission);
  assert.equal(moved.config.location.lon, -81.3856);
  const junk = applyConfig(SEED, { location: { name: "Nowhere", lat: 120, lon: 0 } });
  assert.equal(junk.ok, false);
});

test("constant-time compare and basic header", () => {
  assert.equal(safeEq("Basic abc", "Basic abc"), true);
  assert.equal(safeEq("Basic abc", "Basic abd"), false);
  assert.equal(safeEq("short", "much-longer-value"), false);
  assert.equal(safeEq("abc", 12), false);
  const header = basicHeader("fern", "correct horse");
  assert.equal(header.startsWith("Basic "), true);
  assert.equal(safeEq(header, basicHeader("fern", "correct horse")), true);
  assert.equal(safeEq(header, basicHeader("fern", "wrong")), false);
});

test("slug gate: root 404 when MT_SLUG is set, app only under /m/<slug>/", () => {
  assert.equal(routePath("/", {}).type, "app");
  assert.equal(routePath("/api/state", {}).type, "api");
  const env = { MT_SLUG: "long-secret-slug" };
  assert.equal(routePath("/", env).type, "gone");
  assert.equal(routePath("/api/state", env).type, "gone");
  assert.equal(routePath("/m/wrong/api/state", env).type, "gone");
  assert.equal(routePath("/m/long-secret-slug", env).type, "redirect");
  assert.equal(routePath("/m/long-secret-slug/", env).type, "app");
  assert.equal(routePath("/m/long-secret-slug/api/day/2026-12-10", env).path, "/api/day/2026-12-10");
  assert.equal(routePath("/nope", env).type, "gone");
  assert.equal(routePath("/", { MT_SLUG: "bad slug" }).type, "gone");
});

test("the page is noindex and its script parses", () => {
  assert.match(PAGE_HTML, /noindex/);
  assert.match(SEC["Content-Security-Policy"], /connect-src 'self'/);
  assert.match(SEC["Content-Security-Policy"], /img-src data:/);
  assert.match(SEC["Cache-Control"], /no-store/);
  assert.match(PAGE_HTML, /function sunTimes/);
  assert.match(PAGE_HTML, /function streakStats/);
  assert.doesNotMatch(PAGE_HTML, /MT_PASSWORD|MT_API_KEY/);
  const parts = PAGE_HTML.split("<script>");
  const src = parts[parts.length - 1].split("</script>")[0];
  assert.doesNotThrow(() => new Function(src));
});

test("directory is validated, stored, and kept when other config is saved", () => {
  const directory = [
    { id: "trading", heading: "Trading", bots: [{ id: "x-buddy", name: "X Buddy", role: "Sentiment scans.", project: "Trading" }] },
    { id: "all", heading: "Across all projects", bots: [{ id: "dr-eggbot", name: "dr eggbot", role: "On-call builder.", status: "Not installed", link: "grokbot://app/v1/bot-template?id=abc" }] },
  ];
  const added = applyConfig(SEED, { directory });
  assert.equal(added.ok, true);
  assert.equal(added.config.directory.length, 2);
  assert.equal(added.config.directory[1].bots[0].link, "grokbot://app/v1/bot-template?id=abc");
  assert.equal(added.config.mission, SEED.mission);
  const later = applyConfig(added.config, { mission: "Keep going" });
  assert.equal(later.ok, true);
  assert.deepEqual(later.config.directory, added.config.directory);
  assert.equal(applyConfig(added.config, { directory: [{ id: "BAD ID", heading: "x", bots: [] }] }).ok, false);
  assert.equal(applyConfig(added.config, { directory: [{ id: "g", heading: "x", bots: [{ id: "b", name: "b", role: "r", link: "javascript:alert(1)" }] }] }).ok, false);
  assert.equal(applyConfig(added.config, { directory: "nope" }).ok, false);
});
