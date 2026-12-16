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
  --done: #1f6b45;
  --done-soft: #e3f2e8;
  --prog: #7a4e0a;
  --prog-soft: #f8efd4;
  --todo-soft: #efeae3;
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
    --done: #9ed7b8;
    --done-soft: #1a3326;
    --prog: #e6c98a;
    --prog-soft: #332a16;
    --todo-soft: #262b27;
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
  --done: #9ed7b8;
  --done-soft: #1a3326;
  --prog: #e6c98a;
  --prog-soft: #332a16;
  --todo-soft: #262b27;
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
.stack > * { min-width: 0; }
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
.btn.primary { background: var(--accent); color: var(--on-accent); border-color: transparent; }
textarea.compact { min-height: 72px; }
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
.brief { padding-bottom: 84px; }
input.quiet {
  width: 100%;
  border: none;
  background: transparent;
  padding: 2px 0;
  min-height: 40px;
  border-radius: 8px;
}
input.quiet:focus { background: var(--surface); }
input.quiet.title {
  font-family: var(--serif);
  font-size: 1.7rem;
  letter-spacing: -0.02em;
  font-weight: 500;
  padding: 0;
  min-height: 48px;
}
input.quiet.phase {
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--faint);
  min-height: 32px;
}
.brief-meta { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.brief-meta input.quiet { width: auto; flex: 1 1 160px; }
input.quiet.chip-input {
  flex: 0 1 200px;
  border-radius: 999px;
  background: var(--good-soft);
  padding: 4px 12px;
}
.counts { display: flex; flex-wrap: wrap; gap: 4px 18px; color: var(--muted); font-variant-numeric: tabular-nums; font-size: 15px; }
.counts b { color: var(--ink); font-weight: 650; }
.gate { display: flex; flex-direction: column; gap: 6px; }
.gate-row { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); font-size: 14px; font-variant-numeric: tabular-nums; }
.bar { height: 8px; border-radius: 999px; background: var(--line); overflow: hidden; }
.bar > i { display: block; height: 100%; width: 0; background: var(--accent-2); }
.mini-bar { margin-top: 8px; }
.road-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; padding: 2px 2px 6px; max-width: 100%; }
.road { display: flex; gap: 8px; width: max-content; min-width: 100%; }
.step-col { width: 116px; flex: none; display: flex; flex-direction: column; gap: 4px; }
.step-cell {
  width: 100%;
  min-height: 76px;
  border: 0;
  border-radius: 12px;
  padding: 8px;
  text-align: left;
  background: var(--todo-soft);
  color: var(--muted);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.step-cell .n { font-size: 12px; letter-spacing: 0.04em; font-variant-numeric: tabular-nums; }
.step-cell .l { font-weight: 600; font-size: 13px; line-height: 1.25; overflow-wrap: anywhere; }
.step-cell.done { background: var(--done-soft); color: var(--done); }
.step-cell.in_progress { background: var(--prog-soft); color: var(--prog); }
.step-cell.sel { box-shadow: inset 0 0 0 2px var(--accent); }
.here { min-height: 1.1em; font-size: 11px; font-weight: 700; color: var(--prog); text-align: center; }
.road-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; color: var(--faint); font-size: 13px; }
.sw { width: 12px; height: 12px; border-radius: 3px; display: inline-block; margin-right: 6px; vertical-align: -1px; }
.sw.done { background: var(--done-soft); box-shadow: inset 0 0 0 1px var(--done); }
.sw.prog { background: var(--prog-soft); box-shadow: inset 0 0 0 1px var(--prog); }
.sw.todo { background: var(--todo-soft); box-shadow: inset 0 0 0 1px var(--muted); }
.stepbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 10px 12px;
}
.stepbar .grow { flex: 1 1 180px; }
.filter-note {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  justify-content: space-between;
}
.head-row { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; justify-content: space-between; }
.seg { display: flex; flex-wrap: wrap; gap: 6px; }
.seg button {
  min-height: 44px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  padding: 6px 12px;
  font-size: 14px;
}
.seg button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); border-color: transparent; }
.card.current { border-color: var(--accent-2); }
.task {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
  padding: 10px 0;
  border-top: 1px solid var(--line);
}
.task:first-child { border-top: none; }
.task-main { flex: 1 1 200px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.task-side { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.task .checkline, .checkline.slim { width: auto; min-width: 44px; padding: 8px; }
.task.done .task-main input[data-field="action-text"] { color: var(--muted); text-decoration: line-through; }
select.owner-select {
  width: auto;
  min-width: 5.75rem;
  max-width: 8.5rem;
  min-height: 36px;
  border-radius: 999px;
  padding: 4px 28px 4px 12px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
select.owner-select.you { background: var(--accent); color: var(--on-accent); border-color: transparent; }
select.owner-select.both { color: var(--accent-2); border-color: var(--accent-2); }
select.owner-select.cody { background: var(--prog-soft); color: var(--prog); border-color: transparent; }
select.owner-select.projy { background: var(--done-soft); color: var(--done); border-color: transparent; }
.subhead { flex-wrap: wrap; }
.subhead > input, .head-row > input.grow { flex: 1 1 180px; min-width: 0; }
.who {
  flex: none;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 4px 8px;
  border-radius: 999px;
  line-height: 1.3;
}
.who[hidden] { display: none !important; }
.who.you { background: var(--accent); color: var(--on-accent); }
.who.both { border: 1px solid var(--accent-2); color: var(--accent-2); }
.who.cody { background: var(--prog-soft); color: var(--prog); }
.who.projy { background: var(--done-soft); color: var(--done); }
.who.other { border: 1px solid var(--line); color: var(--muted); }
.group { display: flex; flex-direction: column; gap: 6px; }
.list { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.it + .it { border-top: 1px solid var(--line); }
.it > summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  align-items: baseline;
  padding: 12px 14px;
}
.it > summary::-webkit-details-marker { display: none; }
.it > summary::after { content: "▸"; margin-left: auto; color: var(--faint); font-size: 12px; }
.it[open] > summary::after { content: "▾"; }
.it-kind { font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--faint); font-weight: 700; }
.it-title { flex: 1 1 160px; min-width: 0; font-weight: 600; }
.it.done .it-title { color: var(--muted); text-decoration: line-through; }
.it-meta { display: flex; gap: 8px; align-items: center; }
.it-body { padding: 0 14px 14px; display: flex; flex-direction: column; gap: 10px; }
.drawer { border-top: 1px solid var(--line); padding-top: 8px; }
.drawer > summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  align-items: baseline;
  min-height: 44px;
}
.drawer > summary::-webkit-details-marker { display: none; }
.drawer > summary::before { content: "▸"; color: var(--faint); }
.drawer[open] > summary::before { content: "▾"; }
.drawer > summary h3 { display: inline; }
.drawer .aside { color: var(--faint); font-size: 14px; }
.drawer[open] > summary { margin-bottom: 10px; }
.log { list-style: none; margin: 0; padding: 0; }
.log li {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  align-items: baseline;
  padding: 8px 0;
  border-top: 1px solid var(--line);
}
.log time { width: 4.8rem; color: var(--faint); font-variant-numeric: tabular-nums; font-size: 13px; }
.log li > span { flex: 1 1 160px; min-width: 0; }
.idea { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 12px; background: color-mix(in srgb, var(--line) 35%, var(--surface)); }
.idea-top { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.idea p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid currentColor;
}
.tag.idea { color: var(--accent-2); }
.tag.feature { color: var(--prog); }
.tag.tweak { color: var(--done); }
.tag.bug { color: var(--warn); }
.ideas { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.linkish { background: none; border: none; color: var(--accent-2); padding: 8px; min-height: 44px; }
.fab {
  position: fixed;
  z-index: 25;
  right: calc(16px + env(safe-area-inset-right, 0px));
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  min-height: 48px;
  padding: 0 18px;
  border: none;
  border-radius: 999px;
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 650;
  box-shadow: var(--shadow);
}
.scrim { position: fixed; inset: 0; z-index: 40; background: rgba(20, 16, 12, 0.45); }
.sheet {
  position: fixed;
  z-index: 41;
  left: 0;
  right: 0;
  bottom: 0;
  max-height: min(92dvh, 640px);
  overflow: auto;
  background: var(--surface);
  border-top: 1px solid var(--line);
  border-radius: 20px 20px 0 0;
  padding: 18px max(16px, env(safe-area-inset-right, 0px)) calc(18px + env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px));
}
.sheet-in { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
.sheet h3 { font-family: var(--serif); font-weight: 500; font-size: 1.4rem; margin: 0; }
.empty {
  padding: 14px;
  border: 1.5px dashed var(--line);
  border-radius: 12px;
  color: var(--muted);
  text-align: center;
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
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Mission Tracker">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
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
