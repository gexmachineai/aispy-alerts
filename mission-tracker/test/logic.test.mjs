import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  applyConfig,
  daysBetween,
  etDate,
  groupOpenItems,
  habitIdsOf,
  isSunday,
  LIMITS,
  mergeCheckin,
  nextStepStatus,
  parseDate,
  projectBriefStats,
  safeEq,
  scoreDay,
  selectProjectItems,
  streakStats,
  sundayOnOrBefore,
  sunTimes,
  tzOffsetHours,
  validateReview,
} from "../src/logic.js";
import { SEED } from "../src/seed.js";
import worker, { basicHeader, routePath, SEC } from "../src/index.js";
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

const legacyProjects = [
  {
    id: "trading",
    name: "Trading",
    projects: [
      {
        id: "book",
        name: "Book",
        actions: [{ id: "plan", text: "Read the plan", done: false, color: "red" }],
      },
    ],
  },
];

const richProjects = [
  {
    id: "trading",
    name: "Trading",
    projects: [
      {
        id: "book",
        name: "Spanish App",
        phase: "v1",
        subtitle: "Build tracker",
        target: "Launch",
        session_note: "Last stretch",
        actions: [
          { id: "ship", text: "OK sending it live", done: false, hint: " Phone size ", owner: " You " },
          { id: "fix", text: "Fix the gym notes", done: true, owner: "Cody" },
        ],
        steps: [
          { id: "second", num: 2, title: "Launch", status: "todo", detail: "Ship it" },
          { id: "first", num: 1, title: "Thin slice", status: "in_progress" },
        ],
        items: [
          { id: "q1", title: "Keep the heatmap?", kind: "question", group: "before_launch", step_id: "first", owner: "You", done: false, detail: "Ask tomorrow" },
          { id: "t1", title: "Write the brief", kind: "task", group: "before_beta", step_id: "first", done: true },
          { id: "f1", title: "Edge overflow", kind: "fix", group: "after_launch", step_id: "second", done: false },
          { id: "d1", title: "Name the phases", kind: "decision", group: "general", done: false },
        ],
        changes: [
          { id: "c1", date: "2026-12-10", text: "Opened the roadmap" },
          { id: "c2", date: "2026-12-12", text: "Added the session" },
        ],
        ideas: [
          { id: "i1", text: " Pin lessons ", type: "feature", context: "Current session", created_at: "2026-12-12T15:04:05.123Z" },
          { id: "i2", text: "Old thought", type: "idea", archived: true },
        ],
      },
    ],
  },
];

test("legacy project actions round-trip and do not change the daily percentage", () => {
  const out = applyConfig(SEED, { projects: legacyProjects });
  assert.equal(out.ok, true);
  assert.deepEqual(out.config.projects, [
    {
      id: "trading",
      name: "Trading",
      projects: [
        {
          id: "book",
          name: "Book",
          actions: [{ id: "plan", text: "Read the plan", done: false }],
        },
      ],
    },
  ]);
  const ids = habitIdsOf(out.config);
  assert.equal(ids.includes("plan"), false);
  const scored = scoreDay({ wake: true, plan: true }, ids);
  assert.equal(scored.done, 1);
  const checked = mergeCheckin(null, { checks: { wake: true, plan: true } }, ids);
  assert.equal(checked.ok, true);
  assert.equal(checked.day.habit_done, 1);
  assert.equal(checked.day.completion_pct, scored.pct);
  assert.equal(checked.day.checks.plan, true);
  assert.equal(checked.day.checks.wake, true);
});

test("roadmap fields validate, normalize, and survive an unrelated config patch", () => {
  const out = applyConfig(SEED, { projects: richProjects });
  assert.equal(out.ok, true);
  const project = out.config.projects[0].projects[0];
  assert.equal(project.phase, "v1");
  assert.equal(project.subtitle, "Build tracker");
  assert.equal(project.target, "Launch");
  assert.equal(project.session_note, "Last stretch");
  assert.deepEqual(project.actions, [
    { id: "ship", text: "OK sending it live", done: false, hint: "Phone size", owner: "You" },
    { id: "fix", text: "Fix the gym notes", done: true, owner: "Cody" },
  ]);
  assert.deepEqual(project.steps.map((step) => step.id), ["first", "second"]);
  assert.equal(project.steps[0].detail, undefined);
  assert.equal(project.steps[1].detail, "Ship it");
  assert.equal(project.ideas[0].text, "Pin lessons");
  assert.equal(project.ideas[0].context, "Current session");
  assert.deepEqual(project.ideas[1], { id: "i2", text: "Old thought", type: "idea", context: "General", archived: true });
  const again = applyConfig(out.config, {
    location: { name: "Ponte Vedra Beach, FL", lat: 30.2394, lon: -81.3856 },
  });
  assert.equal(again.ok, true);
  assert.deepEqual(again.config.projects, out.config.projects);
  assert.equal(again.config.location.name, "Ponte Vedra Beach, FL");

  const cleared = applyConfig(SEED, {
    projects: [
      {
        id: "trading",
        name: "Trading",
        projects: [
          {
            id: "book",
            name: "Book",
            phase: "",
            actions: [{ id: "read", text: "Read", done: false, hint: "  ", owner: "" }],
            steps: [],
            items: [],
            changes: [],
            ideas: [],
          },
        ],
      },
    ],
  });
  assert.equal(cleared.ok, true);
  assert.deepEqual(cleared.config.projects[0].projects[0], {
    id: "book",
    name: "Book",
    actions: [{ id: "read", text: "Read", done: false }],
  });
});

test("roadmap validation rejects bad shape and enforces caps", () => {
  function reject(project, error) {
    const out = applyConfig(SEED, {
      projects: [{ id: "trading", name: "Trading", projects: [project] }],
    });
    assert.equal(out.ok, false);
    assert.equal(out.error, error);
  }
  const base = { id: "book", name: "Book", actions: [{ id: "read", text: "Read", done: false }] };
  reject({ id: "book", name: "Book" }, "project actions must be a list");
  reject({ ...base, actions: [{ id: "read", text: "Read", done: "false" }] }, "next action done must be true or false");
  reject({ ...base, actions: [{ id: "read", text: "Read", done: false }, { id: "read", text: "Again", done: false }] }, "Duplicate action id");
  reject({ ...base, steps: [{ id: "a", num: 1, title: "A", status: "active" }] }, "roadmap step status is invalid");
  reject({ ...base, steps: [{ id: "a", num: 0, title: "A", status: "todo" }] }, "roadmap step number must be an integer from 1 to 999");
  reject({ ...base, steps: [{ id: "a", num: 1.5, title: "A", status: "todo" }] }, "roadmap step number must be an integer from 1 to 999");
  reject({
    ...base,
    steps: [
      { id: "a", num: 1, title: "A", status: "todo" },
      { id: "b", num: 1, title: "B", status: "todo" },
    ],
  }, "Duplicate roadmap step number");
  reject({
    ...base,
    steps: [{ id: "a", num: 1, title: "A", status: "todo" }],
    items: [{ id: "m", title: "Missing", kind: "task", group: "general", step_id: "nope", done: false }],
  }, "open item step does not match a roadmap step");
  reject({
    ...base,
    items: [{ id: "m", title: "Simplify", kind: "simplify", group: "general", done: false }],
  }, "open item kind is invalid");
  reject({
    ...base,
    items: [{ id: "m", title: "When", kind: "task", group: "before-launch", done: false }],
  }, "open item group is invalid");
  reject({ ...base, changes: [{ id: "c", date: "2026-02-31", text: "Nope" }] }, "recent change date must be YYYY-MM-DD");
  reject({ ...base, ideas: [{ id: "i", text: "Note", type: "note", context: "General" }] }, "idea type is invalid");
  reject({ ...base, ideas: [{ id: "i", text: "Note", type: "idea", context: "This week" }] }, "idea context is invalid");
  reject({ ...base, ideas: [{ id: "i", text: "Note", type: "idea", archived: "yes" }] }, "idea archived must be true or false");
  reject({ ...base, ideas: [{ id: "i", text: "Note", type: "idea", created_at: "yesterday" }] }, "idea time is invalid");
  reject({ ...base, actions: [{ id: "read", text: "Read", done: false, owner: "x".repeat(25) }] }, "Owner is too long");
  const steps = [];
  for (let n = 1; n <= LIMITS.stepsPerProject + 1; n++) {
    steps.push({ id: `s${n}`, num: n, title: "Step", status: "todo" });
  }
  reject({ ...base, steps }, "Too many roadmap steps");
});

test("brief stats, step cycling, and item filters stay off the habit score", () => {
  assert.equal(nextStepStatus("todo"), "in_progress");
  assert.equal(nextStepStatus("in_progress"), "done");
  assert.equal(nextStepStatus("done"), "todo");
  assert.equal(nextStepStatus("active"), "todo");

  const project = applyConfig(SEED, { projects: richProjects }).config.projects[0].projects[0];
  const stats = projectBriefStats(project);
  assert.equal(stats.stepsDone, 0);
  assert.equal(stats.stepsTotal, 2);
  assert.equal(stats.openItems, 3);
  assert.equal(stats.openBefore, 1);
  assert.equal(stats.openAfter, 1);
  assert.equal(stats.openGeneral, 1);
  assert.equal(stats.sessionDone, 1);
  assert.equal(stats.sessionTotal, 2);
  assert.equal(stats.currentId, "first");
  assert.deepEqual(stats.hereIds, ["first"]);

  const open = selectProjectItems(project, { stepId: "first", kind: "all", done: false });
  assert.deepEqual(open.map((item) => item.id), ["q1"]);
  const done = selectProjectItems(project, { stepId: "first", kind: "question", done: true });
  assert.deepEqual(done, []);
  const questions = selectProjectItems(project, { kind: "question", done: false });
  assert.deepEqual(questions.map((item) => item.id), ["q1"]);
  const groups = groupOpenItems(selectProjectItems(project, { done: false }));
  assert.deepEqual(groups.map((group) => group.id), ["before_launch", "after_launch", "general"]);
  assert.equal(groups[0].label, "Before launch");
  assert.deepEqual(groups[0].items.map((item) => item.id), ["q1"]);

  const markers = projectBriefStats({
    steps: [
      { id: "a", num: 2, title: "Later", status: "in_progress" },
      { id: "b", num: 1, title: "Now", status: "in_progress" },
      { id: "c", num: 3, title: "Done", status: "done" },
    ],
  });
  assert.deepEqual(markers.hereIds, ["a", "b"]);
  assert.equal(markers.currentId, "b");
  assert.equal(markers.stepsDone, 1);

  const nextOpen = projectBriefStats({
    steps: [
      { id: "c", num: 3, title: "Later", status: "todo" },
      { id: "a", num: 1, title: "First", status: "done" },
      { id: "b", num: 2, title: "Next", status: "todo" },
    ],
  });
  assert.deepEqual(nextOpen.hereIds, ["b"]);
  assert.equal(nextOpen.currentTitle, "Next");
  assert.deepEqual(projectBriefStats({ steps: [{ id: "a", num: 1, title: "Done", status: "done" }] }).hereIds, []);

  const ids = habitIdsOf(applyConfig(SEED, { projects: richProjects }).config);
  assert.equal(scoreDay({ ship: true, fix: true, q1: true }, ids).done, 0);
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

test("root stays open when MT_SLUG is set, and /m/<slug>/ still routes", () => {
  assert.equal(routePath("/", {}).type, "app");
  assert.equal(routePath("/api/state", {}).type, "api");
  const env = { MT_SLUG: "long-secret-slug" };
  assert.equal(routePath("/", env).type, "app");
  assert.equal(routePath("/api/state", env).type, "api");
  assert.equal(routePath("/api/state/", env).path, "/api/state");
  assert.equal(routePath("/m/wrong/api/state", env).type, "gone");
  assert.equal(routePath("/m/long-secret-slug", env).type, "redirect");
  assert.equal(routePath("/m/long-secret-slug/", env).type, "app");
  assert.equal(routePath("/m/long-secret-slug/api/state", env).path, "/api/state");
  assert.equal(routePath("/m/long-secret-slug/api/day/2026-12-10", env).path, "/api/day/2026-12-10");
  assert.equal(routePath("/nope", env).type, "miss");
  assert.equal(routePath("/", { MT_SLUG: "bad slug" }).type, "app");
  assert.equal(routePath("/api/state", { MT_SLUG: "bad slug" }).type, "api");
  assert.equal(routePath("/m/bad slug/", { MT_SLUG: "bad slug" }).type, "gone");
});

test("the page is noindex and its script parses", () => {
  assert.match(PAGE_HTML, /noindex/);
  assert.match(SEC["Content-Security-Policy"], /connect-src 'self'/);
  assert.match(SEC["Content-Security-Policy"], /img-src data:/);
  assert.match(SEC["Cache-Control"], /no-store/);
  assert.match(PAGE_HTML, /function sunTimes/);
  assert.match(PAGE_HTML, /function streakStats/);
  assert.match(PAGE_HTML, /function viewBrief/);
  assert.match(PAGE_HTML, /function apiRoot/);
  assert.match(PAGE_HTML, /apple-mobile-web-app-title/);
  assert.match(PAGE_HTML, /<title>Mission Tracker<\/title>/);
  assert.match(PAGE_HTML, /\+ Note idea/);
  assert.match(PAGE_HTML, /data-act="open-project"/);
  assert.match(PAGE_HTML, /steps\.length >= 24/);
  assert.match(PAGE_HTML, /items\.length >= 50/);
  assert.match(PAGE_HTML, /ideas\.length >= 50/);
  assert.equal(LIMITS.stepsPerProject, 24);
  assert.equal(LIMITS.itemsPerProject, 50);
  assert.equal(LIMITS.ideasPerProject, 50);
  assert.equal(LIMITS.bodyBytes, 262144);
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

test("a projects PATCH keeps steps, items, changes, and ideas, and leaves the directory untouched", () => {
  const directory = [
    { id: "trading", heading: "Trading", bots: [{ id: "x-buddy", name: "X Buddy", role: "Sentiment scans." }] },
  ];
  const withDir = applyConfig(SEED, { directory });
  assert.equal(withDir.ok, true);
  const withRoadmap = applyConfig(withDir.config, { projects: richProjects });
  assert.equal(withRoadmap.ok, true);
  assert.deepEqual(withRoadmap.config.directory, withDir.config.directory);
  // No-op round trip: send the stored projects back exactly as returned.
  const roundTrip = applyConfig(withRoadmap.config, { projects: withRoadmap.config.projects });
  assert.equal(roundTrip.ok, true);
  assert.deepEqual(roundTrip.config.projects, withRoadmap.config.projects);
  const project = roundTrip.config.projects[0].projects[0];
  assert.equal(project.steps.length, 2);
  assert.equal(project.items.length, 4);
  assert.equal(project.changes.length, 2);
  assert.equal(project.ideas.length, 2);
  assert.deepEqual(roundTrip.config.directory, withDir.config.directory);
  // An edit to one roadmap field keeps the rest and the directory.
  const edited = JSON.parse(JSON.stringify(roundTrip.config.projects));
  edited[0].projects[0].items[0].done = true;
  const afterEdit = applyConfig(roundTrip.config, { projects: edited });
  assert.equal(afterEdit.ok, true);
  const p2 = afterEdit.config.projects[0].projects[0];
  assert.equal(p2.items.find((i) => i.id === "q1").done, true);
  assert.equal(p2.steps.length, 2);
  assert.equal(p2.changes.length, 2);
  assert.equal(p2.ideas.length, 2);
  assert.deepEqual(afterEdit.config.directory, withDir.config.directory);
});

function memoryDb() {
  const saved = { config: null };
  function statement(sql) {
    const bound = [];
    const api = {
      bind(...args) {
        bound.splice(0, bound.length, ...args);
        return api;
      },
      async run() {
        if (sql.includes("INSERT INTO config")) saved.config = { body: bound[0] };
        return { success: true };
      },
      async first() {
        if (sql.includes("FROM config")) return saved.config;
        return null;
      },
      async all() {
        return { results: [] };
      },
    };
    return api;
  }
  return {
    prepare: statement,
    async batch() {
      return [];
    },
  };
}

function authEnv(extra) {
  return {
    MT_PASSWORD: "correct horse",
    MT_API_KEY: "api-key-value",
    DB: memoryDb(),
    ...extra,
  };
}

test("root / and /api/state require auth, and /m/<slug>/ still accepts the same login", async () => {
  const env = authEnv();
  const slugEnv = authEnv({ MT_SLUG: "long-secret-slug" });
  const basic = { Authorization: basicHeader("fern", "correct horse") };
  const bearer = { Authorization: "Bearer api-key-value" };

  const pageDenied = await worker.fetch(new Request("https://mission-tracker.example/"), env);
  assert.equal(pageDenied.status, 401);
  assert.match(pageDenied.headers.get("WWW-Authenticate"), /Basic realm="Mission Tracker"/);
  const pageBody = await pageDenied.text();
  assert.equal(pageBody, "Unauthorized");
  assert.doesNotMatch(pageBody, /<title>Mission Tracker<\/title>/);

  const pageBad = await worker.fetch(new Request("https://mission-tracker.example/", {
    headers: { Authorization: basicHeader("fern", "wrong") },
  }), env);
  assert.equal(pageBad.status, 401);
  assert.equal(await pageBad.text(), "Unauthorized");

  const pageBearer = await worker.fetch(new Request("https://mission-tracker.example/", { headers: bearer }), env);
  assert.equal(pageBearer.status, 401);

  const pageOk = await worker.fetch(new Request("https://mission-tracker.example/", { headers: basic }), env);
  assert.equal(pageOk.status, 200);
  assert.match(pageOk.headers.get("Content-Type"), /text\/html/);
  const html = await pageOk.text();
  assert.match(html, /<title>Mission Tracker<\/title>/);
  assert.match(html, /function apiRoot/);

  const apiDenied = await worker.fetch(new Request("https://mission-tracker.example/api/state"), env);
  assert.equal(apiDenied.status, 401);
  assert.match(apiDenied.headers.get("WWW-Authenticate"), /Basic realm="Mission Tracker"/);
  const apiDeniedBody = await apiDenied.text();
  assert.match(apiDeniedBody, /Unauthorized/);
  assert.doesNotMatch(apiDeniedBody, /"config"/);

  const apiBasic = await worker.fetch(new Request("https://mission-tracker.example/api/state", { headers: basic }), env);
  assert.equal(apiBasic.status, 200);
  const basicJson = await apiBasic.json();
  assert.equal(basicJson.ok, true);
  assert.ok(basicJson.config.mission);

  const apiBearer = await worker.fetch(new Request("https://mission-tracker.example/api/state", { headers: bearer }), env);
  assert.equal(apiBearer.status, 200);
  assert.equal((await apiBearer.json()).ok, true);

  const rootWithSlug = await worker.fetch(new Request("https://mission-tracker.example/"), slugEnv);
  assert.equal(rootWithSlug.status, 401);
  assert.match(rootWithSlug.headers.get("WWW-Authenticate"), /Basic realm="Mission Tracker"/);

  const rootApiWithSlug = await worker.fetch(new Request("https://mission-tracker.example/api/state"), slugEnv);
  assert.equal(rootApiWithSlug.status, 401);

  const slugRedirect = await worker.fetch(new Request("https://mission-tracker.example/m/long-secret-slug"), slugEnv);
  assert.equal(slugRedirect.status, 302);
  assert.equal(slugRedirect.headers.get("Location"), "/m/long-secret-slug/");

  const slugDenied = await worker.fetch(new Request("https://mission-tracker.example/m/long-secret-slug/"), slugEnv);
  assert.equal(slugDenied.status, 401);

  const slugPage = await worker.fetch(new Request("https://mission-tracker.example/m/long-secret-slug/", { headers: basic }), slugEnv);
  assert.equal(slugPage.status, 200);
  assert.match(await slugPage.text(), /<title>Mission Tracker<\/title>/);

  const slugApi = await worker.fetch(new Request("https://mission-tracker.example/m/long-secret-slug/api/state", { headers: bearer }), slugEnv);
  assert.equal(slugApi.status, 200);
  assert.equal((await slugApi.json()).ok, true);

  const wrongSlug = await worker.fetch(new Request("https://mission-tracker.example/m/wrong/api/state", { headers: basic }), slugEnv);
  assert.equal(wrongSlug.status, 404);
  assert.equal(await wrongSlug.text(), "Not found");
});
