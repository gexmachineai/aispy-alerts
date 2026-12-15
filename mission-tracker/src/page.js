import { PURE_SOURCE } from "./pure.js";
import { APP_SOURCE } from "./app.js";

const CSS = `
:root {
  color-scheme: light;
  --bg: #f3efe7;
  --surface: #fffcf8;
  --ink: #1c1916;
  --muted: #655e55;
  --faint: #8a8176;
  --line: #ddd4c6;
  --accent: #234237;
  --accent-2: #3d6a54;
  --on-accent: #f6f3ec;
  --good-soft: #e7f0ea;
  --warn: #8c3d32;
  --shadow: 0 10px 30px rgba(48, 38, 22, 0.05);
  --heat-0: #e4ddd2;
  --heat-1: #d5ddd4;
  --heat-2: #7d9e8c;
  --heat-3: #234237;
  --serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #121411;
    --surface: #1c1f1b;
    --ink: #f3efe6;
    --muted: #b7b0a4;
    --faint: #8d877c;
    --line: #31362f;
    --accent: #d7cbb6;
    --accent-2: #a9c3b4;
    --on-accent: #1c1916;
    --good-soft: #24302a;
    --warn: #e7b1a6;
    --shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
    --heat-0: #262a26;
    --heat-1: #334038;
    --heat-2: #5d7f6c;
    --heat-3: #d7cbb6;
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #121411;
  --surface: #1c1f1b;
  --ink: #f3efe6;
  --muted: #b7b0a4;
  --faint: #8d877c;
  --line: #31362f;
  --accent: #d7cbb6;
  --accent-2: #a9c3b4;
  --on-accent: #1c1916;
  --good-soft: #24302a;
  --warn: #e7b1a6;
  --shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  --heat-0: #262a26;
  --heat-1: #334038;
  --heat-2: #5d7f6c;
  --heat-3: #d7cbb6;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  min-height: 100dvh;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 17px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
button, input, textarea, select { font: inherit; color: inherit; touch-action: manipulation; }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible {
  outline: 2px solid var(--accent-2);
  outline-offset: 2px;
}
button { cursor: pointer; }
header {
  position: sticky;
  top: 0;
  z-index: 5;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px 16px;
  align-items: center;
  padding: calc(12px + env(safe-area-inset-top)) 20px 10px;
  background: var(--bg);
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}
.eyebrow {
  margin: 0;
  font-family: var(--serif);
  font-size: 1.35rem;
  letter-spacing: -0.02em;
}
.brand-verse { margin: 0; color: var(--faint); font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; }
.tools { display: flex; align-items: center; gap: 10px; }
#status { margin: 0; min-width: 5.5rem; text-align: right; font-size: 13px; color: var(--faint); }
#status[data-state="saving"] { color: var(--muted); }
#status[data-state="saved"] { color: var(--accent-2); }
#status[data-state="error"] { color: var(--warn); }
#theme-btn, nav button, .btn, .icon-btn {
  min-height: 44px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  padding: 0 14px;
}
#theme-btn { min-width: 44px; }
nav { grid-column: 1 / -1; display: flex; gap: 6px; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 2px; }
nav button { flex: none; color: var(--muted); background: transparent; }
nav button[aria-current="page"] { background: var(--accent); color: var(--on-accent); border-color: transparent; }
main {
  max-width: 980px;
  margin: 0 auto;
  padding: 22px 20px calc(32px + env(safe-area-inset-bottom));
}
h2 { font-family: var(--serif); font-weight: 500; font-size: 1.7rem; letter-spacing: -0.02em; margin: 0; }
h3 { margin: 0; font-size: 1rem; font-weight: 600; }
.kicker {
  margin: 0 0 8px;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--faint);
}
.muted { color: var(--muted); }
.faint { color: var(--faint); }
.stack { display: flex; flex-direction: column; gap: 22px; }
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 16px;
  box-shadow: var(--shadow);
}
.banner {
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--warn) 12%, var(--surface));
  color: var(--warn);
}
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 18px 28px;
  align-items: center;
}
.mission { font-family: var(--serif); font-size: 1.28rem; line-height: 1.4; margin: 10px 0 0; max-width: 40rem; }
.verse { margin: 10px 0 0; color: var(--muted); font-family: var(--serif); font-style: italic; max-width: 40rem; }
.verse cite { font-style: normal; letter-spacing: 0.04em; font-size: 0.92rem; color: var(--faint); }
.dates, .row, .split { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dates { margin-bottom: 16px; }
.icon-btn { min-width: 44px; padding: 0 12px; font-size: 1.25rem; line-height: 1; }
.date-read { font-variant-numeric: tabular-nums; }
input[type="date"], input[type="time"], input[type="text"], input[type="number"], textarea, select {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 16px;
  min-height: 44px;
}
textarea { width: 100%; min-height: 110px; resize: vertical; line-height: 1.45; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field > span, .lbl { font-size: 14px; color: var(--muted); }
.grow { flex: 1; min-width: 0; }
.dial-wrap { position: relative; width: 132px; height: 132px; }
.dial { width: 132px; height: 132px; display: block; }
.dial-track, .dial-val { fill: none; stroke-width: 8; }
.dial-track { stroke: var(--line); }
.dial-val {
  stroke: var(--accent);
  stroke-linecap: round;
  transform: rotate(-90deg);
  transform-origin: 60px 60px;
  transition: stroke-dashoffset .35s ease;
}
.dial-label {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.dial-label strong { font-family: var(--serif); font-size: 1.7rem; font-weight: 500; line-height: 1; }
.dial-label span, .stat span { color: var(--faint); font-size: 12px; letter-spacing: 0.04em; }
.habits { display: flex; flex-direction: column; gap: 8px; }
.habit, .checkline {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  text-align: left;
  min-height: 56px;
  padding: 10px 14px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--surface);
}
.habit[aria-pressed="true"], .checkline[aria-pressed="true"] { background: var(--good-soft); border-color: transparent; }
.tick {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid var(--accent);
  flex: none;
  display: grid;
  place-items: center;
}
.habit[aria-pressed="true"] .tick, .checkline[aria-pressed="true"] .tick, .cell.on {
  background: var(--accent);
  border-color: var(--accent);
}
.habit[aria-pressed="true"] .tick::after, .checkline[aria-pressed="true"] .tick::after {
  content: "";
  width: 8px;
  height: 5px;
  border-left: 2px solid var(--on-accent);
  border-bottom: 2px solid var(--on-accent);
  transform: rotate(-45deg) translate(1px, -1px);
}
.top3 { display: flex; flex-direction: column; gap: 8px; }
.top3 .line { display: flex; gap: 8px; align-items: center; }
.top3 input { flex: 1; }
.stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.stat {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 14px 16px;
  box-shadow: var(--shadow);
}
.stat b { display: block; font-family: var(--serif); font-size: 2rem; font-weight: 500; letter-spacing: -0.03em; }
.note { margin: 8px 0 0; color: var(--muted); font-size: 15px; }
.timeline { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.timeline li {
  display: grid;
  grid-template-columns: 92px 16px 1fr;
  gap: 12px;
  align-items: stretch;
}
.timeline time { padding: 12px 0; color: var(--muted); font-variant-numeric: tabular-nums; font-size: 15px; }
.rail { position: relative; }
.rail::before {
  content: "";
  position: absolute;
  left: 6px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--line);
}
.timeline li:first-child .rail::before { top: 22px; }
.timeline li:last-child .rail::before { bottom: auto; height: 22px; }
.rail i {
  position: absolute;
  top: 18px;
  left: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent);
}
.timeline .what { padding: 10px 0 16px; }
.sunline { margin: 0 0 14px; color: var(--muted); }
.month-scroll, .heat-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
table.month { border-collapse: separate; border-spacing: 3px; min-width: 100%; }
table.month th, table.month td { font-weight: 500; font-size: 12px; text-align: center; color: var(--faint); }
table.month .name {
  position: sticky;
  left: 0;
  z-index: 1;
  text-align: left;
  background: var(--bg);
  min-width: 168px;
  max-width: 240px;
  padding-right: 8px;
  font-size: 14px;
  color: var(--ink);
}
table.month .pillar th {
  text-align: left;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-size: 11px;
  padding-top: 14px;
}
.cell {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  border: none;
  background: var(--heat-0);
  padding: 0;
}
.cell:disabled { opacity: 0.35; }
.cell.today { outline: 2px solid var(--accent-2); outline-offset: 1px; }
.dow { display: block; font-size: 10px; }
.trend { width: 100%; height: 84px; color: var(--accent); display: block; }
.heat { border-collapse: separate; border-spacing: 3px; }
.heat td, .heat th { padding: 0; }
.heat .heat {
  display: block;
  width: 28px;
  height: 28px;
  border-radius: 4px;
}
.heat .out { background: transparent; }
.heat .future { background: transparent; outline: 1px solid var(--line); }
.heat .h0 { background: var(--heat-0); }
.heat .h1 { background: var(--heat-1); }
.heat .h2 { background: var(--heat-2); }
.heat .h3 { background: var(--heat-3); }
.legend { display: flex; align-items: center; gap: 6px; color: var(--faint); font-size: 12px; }
.legend i { width: 14px; height: 14px; border-radius: 3px; display: block; }
.legend .h0 { background: var(--heat-0); }
.legend .h1 { background: var(--heat-1); }
.legend .h2 { background: var(--heat-2); }
.legend .h3 { background: var(--heat-3); }
.editor { display: flex; flex-direction: column; gap: 10px; }
.editor .item, .action {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.editor input[type="text"], .action input[type="text"] { flex: 1; min-width: 160px; }
.danger { color: var(--warn); }
.subhead { display: flex; justify-content: space-between; gap: 8px; align-items: center; margin-bottom: 8px; }
.history { display: flex; flex-direction: column; gap: 8px; }
.history button { text-align: left; border-radius: 12px; }
.pct { color: var(--faint); font-variant-numeric: tabular-nums; font-size: 13px; }

.dir-group { margin-top: 14px; }
.dir-group > summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  min-height: 44px;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--faint);
  border-bottom: 1px solid var(--line);
}
.dir-group > summary::-webkit-details-marker { display: none; }
.dir-group > summary::after { content: "–"; font-size: 16px; }
.dir-group:not([open]) > summary::after { content: "+"; }
.dir-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.dir-bot { padding: 12px 0; border-bottom: 1px solid var(--line); }
.dir-list li:last-child { border-bottom: none; padding-bottom: 2px; }
.dir-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.dir-name { font-weight: 600; }
.dir-role { margin: 4px 0 0; color: var(--muted); font-size: 15px; }
.dir-project { margin: 4px 0 0; font-size: 13px; color: var(--faint); }
.dir-project b { font-weight: 600; color: var(--muted); }
.dir-tag {
  display: inline-block;
  font-size: 12px;
  line-height: 1.3;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--good-soft);
  color: var(--muted);
}
.dir-note { margin: 4px 0 0; font-size: 13px; color: var(--faint); }
.dir-link {
  display: block;
  margin-top: 6px;
  font-size: 13px;
  color: var(--accent-2);
  word-break: break-all;
  user-select: all;
  -webkit-user-select: all;
}
@media (max-width: 720px) {
  .hero { grid-template-columns: 1fr; }
  .stats { grid-template-columns: 1fr; }
  .timeline li { grid-template-columns: 78px 16px 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .dial-val { transition: none; }
}
`;

export const PAGE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="data:,">
<title>Mission Tracker</title>
<script>
try {
  var t = localStorage.getItem("mt-theme");
  if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
} catch (e) {}
</script>
<style>${CSS}</style>
</head>
<body>
<header>
  <div class="brand">
    <p class="eyebrow">Mission Tracker</p>
    <p class="brand-verse" id="brand-verse"></p>
  </div>
  <div class="tools">
    <p id="status" role="status" data-state="idle"></p>
    <button type="button" id="theme-btn" aria-label="Color theme">Auto</button>
  </div>
  <nav id="nav" aria-label="Sections">
    <button type="button" data-nav="today">Today</button>
    <button type="button" data-nav="rhythm">Rhythm</button>
    <button type="button" data-nav="month">Month</button>
    <button type="button" data-nav="compound">Compound</button>
    <button type="button" data-nav="projects">Projects</button>
    <button type="button" data-nav="directory">Bots</button>
    <button type="button" data-nav="sunday">Sunday</button>
    <button type="button" data-nav="settings">Settings</button>
  </nav>
</header>
<main id="main"><p class="muted">Loading…</p></main>
<noscript><p class="banner">Mission Tracker needs JavaScript.</p></noscript>
<script>
${PURE_SOURCE}
${APP_SOURCE}
boot();
</script>
</body>
</html>
`;
