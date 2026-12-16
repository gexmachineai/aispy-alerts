export const APP_SOURCE = `
var S = {
  config: null,
  days: {},
  history: {},
  reviews: {},
  ranges: [],
  known: {},
  today: "",
  date: "",
  month: "",
  year: 0,
  week: "",
  view: "today",
  heatDate: "",
  status: "saved",
  openArea: "",
  openProject: "",
  stepFilter: "",
  kindFilter: "all",
  ideaFilter: "all",
  sheetOpen: false,
  focusSheet: false,
  ideaText: "",
  ideaType: "idea",
  ideaContext: "General",
  sheetError: "",
  drawers: { done: false, log: false },
  openRows: {}
};
var dayTimer = null;
var pendingDate = "";
var cfgTimer = null;
var reviewTimer = null;
var dayEdit = 0;
var cfgEdit = 0;
var reviewEdit = 0;
var DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var DOWL = ["S", "M", "T", "W", "T", "F", "S"];
var PRESETS = [
  { name: "Athens, GA", lat: 33.9519, lon: -83.3576 },
  { name: "Ponte Vedra Beach, FL", lat: 30.2394, lon: -81.3856 }
];

function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function nid(prefix) {
  var alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  var s = prefix + "-";
  for (var i = 0; i < 8; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}
function makeQueue() {
  var chain = Promise.resolve();
  return function (fn) {
    var run = chain.then(fn, fn);
    chain = run.then(function () {}, function () {});
    return run;
  };
}
var enqueueDay = makeQueue();
var enqueueCfg = makeQueue();
var enqueueReview = makeQueue();

function apiRoot() {
  var path = "/";
  try { path = location.pathname || "/"; } catch (e) {}
  if (path.charAt(0) !== "/") path = "/" + path;
  var parts = path.split("/");
  if (parts.length >= 3 && parts[1] === "m" && parts[2]) return "/m/" + parts[2] + "/";
  return "/";
}
function apiUrl(path) {
  var tail = String(path || "");
  if (tail.charAt(0) === "/") tail = tail.slice(1);
  return apiRoot() + tail;
}
function api(path, opt) {
  opt = opt || {};
  return fetch(apiUrl(path), {
    method: opt.method || "GET",
    headers: opt.body ? { "Content-Type": "application/json" } : {},
    body: opt.body,
    cache: "no-store",
    keepalive: !!opt.keepalive
  }).then(function (r) {
    return r.text().then(function (t) {
      var data = {};
      try { data = t ? JSON.parse(t) : {}; } catch (e) { data = {}; }
      if (!r.ok || data.ok === false) throw new Error(data.error || ("Request failed (" + r.status + ")"));
      return data;
    });
  });
}

function setStatus(state, text) {
  S.status = state;
  var el = $("status");
  if (!el) return;
  el.setAttribute("data-state", state);
  el.textContent = text || (state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Not saved");
}

function themeName() {
  try { return localStorage.getItem("mt-theme") || "auto"; } catch (e) { return "auto"; }
}
function applyTheme(name) {
  if (name === "light" || name === "dark") document.documentElement.setAttribute("data-theme", name);
  else document.documentElement.removeAttribute("data-theme");
  try { localStorage.setItem("mt-theme", name); } catch (e) {}
  var btn = $("theme-btn");
  if (btn) btn.textContent = name === "light" ? "Light" : name === "dark" ? "Dark" : "Auto";
}
function cycleTheme() {
  var name = themeName();
  applyTheme(name === "auto" ? "light" : name === "light" ? "dark" : "auto");
}

function longDate(iso) {
  return DOW[weekday(iso)] + ", " + MON[+iso.slice(5, 7) - 1] + " " + (+iso.slice(8)) + ", " + iso.slice(0, 4);
}
function monthLabel(ym) {
  return MON[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4);
}
function monthDates(ym) {
  var y = +ym.slice(0, 4);
  var m = +ym.slice(5, 7);
  var dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  var out = [];
  for (var d = 1; d <= dim; d++) out.push(y + "-" + pad2(m) + "-" + pad2(d));
  return out;
}
function covers(date) {
  for (var i = 0; i < S.ranges.length; i++) {
    if (date >= S.ranges[i].from && date <= S.ranges[i].to) return true;
  }
  return false;
}
function allHabitIds() {
  var ids = [];
  (S.config.pillars || []).forEach(function (p) {
    (p.habits || []).forEach(function (h) { ids.push(h.id); });
  });
  return ids;
}
function findById(list, id) {
  if (!list) return null;
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function moveItem(arr, id, dir) {
  var i = -1;
  for (var n = 0; n < arr.length; n++) if (arr[n].id === id) i = n;
  var j = i + dir;
  if (i < 0 || j < 0 || j >= arr.length) return false;
  var tmp = arr[i];
  arr[i] = arr[j];
  arr[j] = tmp;
  return true;
}
function hasHistory(date) {
  return Object.prototype.hasOwnProperty.call(S.history, date);
}

function materialize(date) {
  if (!S.days[date]) {
    S.days[date] = {
      date: date,
      checks: {},
      top3: ["", "", ""],
      top3_done: [false, false, false],
      reflection: { saw_god: "", fell_short: "" },
      note: "",
      completion_pct: null,
      habit_total: null,
      habit_done: null,
      scored: null,
      empty: true
    };
  }
  var day = S.days[date];
  if (!day.checks) day.checks = {};
  if (!day.reflection) day.reflection = { saw_god: "", fell_short: "" };
  if (day.reflection.saw_god == null) day.reflection.saw_god = "";
  if (day.reflection.fell_short == null) day.reflection.fell_short = "";
  if (day.note == null) day.note = "";
  var top3 = (day.top3 || []).slice(0, 3);
  while (top3.length < 3) top3.push("");
  day.top3 = top3;
  var done = (day.top3_done || []).slice(0, 3);
  while (done.length < 3) done.push(false);
  day.top3_done = done;
  return day;
}
function dayCounts(day) {
  if (day && day.completion_pct != null && day.habit_total != null) {
    return { pct: day.completion_pct, done: day.habit_done || 0, total: day.habit_total };
  }
  return scoreDay((day && day.checks) || {}, allHabitIds());
}
function payloadFor(date) {
  var day = materialize(date);
  var checks = {};
  allHabitIds().forEach(function (id) { checks[id] = day.checks[id] === true; });
  return {
    date: date,
    checks: checks,
    top3: day.top3.slice(0, 3),
    top3_done: day.top3_done.slice(0, 3),
    reflection: { saw_god: day.reflection.saw_god || "", fell_short: day.reflection.fell_short || "" },
    note: day.note || ""
  };
}
function configPayload() {
  return {
    mission: S.config.mission,
    verse: S.config.verse,
    location: S.config.location,
    timeline: S.config.timeline,
    pillars: S.config.pillars,
    projects: S.config.projects,
    objectives: S.config.objectives
  };
}
function applyServerStats(date, day) {
  var local = S.days[date];
  if (!local) return;
  local.completion_pct = day.completion_pct;
  local.habit_done = day.habit_done;
  local.habit_total = day.habit_total;
  local.scored = day.scored;
  local.empty = false;
  S.history[date] = day.completion_pct;
  paintStats(date);
}
function sendDay(date, onFail) {
  var editAtSend = dayEdit;
  if (pendingDate === date) pendingDate = "";
  setStatus("saving", "Saving…");
  return enqueueDay(function () {
    return api("api/checkin", { method: "POST", body: JSON.stringify(payloadFor(date)) }).then(function (data) {
      if (dayEdit !== editAtSend) return;
      applyServerStats(date, data.day);
      setStatus("saved", "Saved");
    }).catch(function (err) {
      setStatus("error", err.message || "Could not save");
      if (dayEdit === editAtSend && onFail) onFail();
    });
  });
}
function saveDaySoon(date, immediate, onFail) {
  dayEdit++;
  setStatus("saving", "Saving…");
  if (dayTimer && pendingDate && pendingDate !== date) {
    var other = pendingDate;
    clearTimeout(dayTimer);
    dayTimer = null;
    pendingDate = "";
    sendDay(other);
  }
  pendingDate = date;
  if (dayTimer) clearTimeout(dayTimer);
  if (immediate) {
    dayTimer = null;
    pendingDate = "";
    return sendDay(date, onFail);
  }
  dayTimer = setTimeout(function () {
    dayTimer = null;
    sendDay(date, onFail);
  }, 550);
  return Promise.resolve();
}
function sendConfig() {
  var editAtSend = cfgEdit;
  setStatus("saving", "Saving…");
  return enqueueCfg(function () {
    return api("api/config", { method: "POST", body: JSON.stringify(configPayload()) }).then(function (data) {
      if (cfgEdit === editAtSend) S.config = data.config;
      setStatus("saved", "Saved");
    }).catch(function (err) {
      setStatus("error", err.message || "Could not save");
    });
  });
}
function saveConfigSoon(immediate) {
  cfgEdit++;
  setStatus("saving", "Saving…");
  if (cfgTimer) clearTimeout(cfgTimer);
  if (immediate) {
    cfgTimer = null;
    return sendConfig();
  }
  cfgTimer = setTimeout(function () {
    cfgTimer = null;
    sendConfig();
  }, 550);
  return Promise.resolve();
}
function materializeReview(week) {
  if (!S.reviews[week]) S.reviews[week] = { week_of: week, wins: "", slipped: "", next_focus: "" };
  return S.reviews[week];
}
function sendReview() {
  var editAtSend = reviewEdit;
  var week = S.week;
  setStatus("saving", "Saving…");
  return enqueueReview(function () {
    var rev = materializeReview(week);
    var body = { week_of: week, wins: rev.wins || "", slipped: rev.slipped || "", next_focus: rev.next_focus || "" };
    return api("api/review", { method: "POST", body: JSON.stringify(body) }).then(function (data) {
      if (reviewEdit === editAtSend) S.reviews[week] = data.review;
      setStatus("saved", "Saved");
    }).catch(function (err) {
      setStatus("error", err.message || "Could not save");
    });
  });
}
function saveReviewSoon(immediate) {
  reviewEdit++;
  setStatus("saving", "Saving…");
  if (reviewTimer) clearTimeout(reviewTimer);
  if (immediate) {
    reviewTimer = null;
    return sendReview();
  }
  reviewTimer = setTimeout(function () {
    reviewTimer = null;
    sendReview();
  }, 550);
  return Promise.resolve();
}
function flushAll() {
  if (dayTimer) {
    var date = pendingDate || S.date;
    clearTimeout(dayTimer);
    dayTimer = null;
    pendingDate = "";
    sendDay(date);
  }
  if (cfgTimer) { clearTimeout(cfgTimer); cfgTimer = null; sendConfig(); }
  if (reviewTimer) { clearTimeout(reviewTimer); reviewTimer = null; sendReview(); }
}
function flushKeepalive() {
  try {
    if (dayTimer && (pendingDate || S.date)) {
      var date = pendingDate || S.date;
      clearTimeout(dayTimer); dayTimer = null; pendingDate = "";
      fetch(apiUrl("api/checkin"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payloadFor(date)), keepalive: true, cache: "no-store" });
    }
    if (cfgTimer && S.config) {
      clearTimeout(cfgTimer); cfgTimer = null;
      fetch(apiUrl("api/config"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(configPayload()), keepalive: true, cache: "no-store" });
    }
    if (reviewTimer && S.week) {
      clearTimeout(reviewTimer); reviewTimer = null;
      var rev = materializeReview(S.week);
      fetch(apiUrl("api/review"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ week_of: S.week, wins: rev.wins || "", slipped: rev.slipped || "", next_focus: rev.next_focus || "" }), keepalive: true, cache: "no-store" });
    }
  } catch (e) {}
}

function ingest(data, replaceDays) {
  S.today = data.today;
  S.config = data.config;
  if (replaceDays) S.days = {};
  (data.days || []).forEach(function (d) { S.days[d.date] = d; });
  if (replaceDays) S.history = {};
  (data.history || []).forEach(function (h) { S.history[h.date] = h.pct; });
  if (replaceDays) S.reviews = {};
  (data.reviews || []).forEach(function (r) { S.reviews[r.week_of] = r; });
  if (data.range) S.ranges.push({ from: data.range.from, to: data.range.to });
}
function ensureRange(from, to) {
  if (covers(from) && covers(to)) return Promise.resolve();
  return api("api/state?from=" + from + "&to=" + to).then(function (data) {
    ingest(data, false);
  });
}
function ensureDate(date) {
  if (covers(date) || S.known[date]) return Promise.resolve();
  return api("api/day/" + date).then(function (data) {
    S.known[date] = true;
    if (data.day && !data.day.empty) {
      S.days[date] = data.day;
      if (data.day.completion_pct != null) S.history[date] = data.day.completion_pct;
    }
  });
}

function dialSVG(pct) {
  var c = 2 * Math.PI * 52;
  var p = Math.max(0, Math.min(100, pct));
  var off = c * (1 - p / 100);
  return '<svg class="dial" viewBox="0 0 120 120" aria-hidden="true"><circle class="dial-track" cx="60" cy="60" r="52"></circle><circle class="dial-val" cx="60" cy="60" r="52" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"></circle></svg>';
}
function paintStats(date) {
  if (S.view !== "today" || S.date !== date) return;
  var day = S.days[date];
  if (!day) return;
  var counts = dayCounts(day);
  var strong = document.querySelector(".dial-label strong");
  var sub = document.querySelector(".dial-label span");
  var wrap = document.querySelector(".dial-wrap");
  var circle = document.querySelector(".dial-val");
  if (strong) strong.textContent = counts.pct + "%";
  if (sub) sub.textContent = counts.done + " of " + counts.total;
  if (wrap) wrap.setAttribute("aria-label", counts.pct + " percent complete, " + counts.done + " of " + counts.total);
  if (circle) {
    var c = 2 * Math.PI * 52;
    circle.setAttribute("stroke-dashoffset", (c * (1 - counts.pct / 100)).toFixed(2));
  }
}
function markNav() {
  document.querySelectorAll("#nav button").forEach(function (btn) {
    if (btn.getAttribute("data-nav") === S.view) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  var verse = $("brand-verse");
  if (verse && S.config && S.config.verse) verse.textContent = S.config.verse.reference || "";
}
function render() {
  var html = "";
  if (!S.config) html = '<p class="muted">Loading…</p>';
  else if (S.view === "today") html = viewToday();
  else if (S.view === "rhythm") html = viewRhythm();
  else if (S.view === "month") html = viewMonth();
  else if (S.view === "compound") html = viewCompound();
  else if (S.view === "projects") html = viewProjects();
  else if (S.view === "directory") html = viewDirectory();
  else if (S.view === "sunday") html = viewSunday();
  else html = viewSettings();
  $("main").innerHTML = html;
  markNav();
  if (S.focusSheet) {
    S.focusSheet = false;
    var box = $("idea-text");
    if (box) box.focus();
  }
}

function viewToday() {
  var day = materialize(S.date);
  var counts = dayCounts(day);
  var mission = S.config.mission || "";
  var verse = S.config.verse || { reference: "", text: "" };
  var html = '<div class="stack">';
  html += '<div class="dates">';
  html += '<button type="button" class="icon-btn" data-act="shift-day" data-dir="-1" aria-label="Previous day">‹</button>';
  html += '<input id="jump-date" type="date" data-field="jump-date" value="' + esc(S.date) + '" min="2000-01-01" max="2100-12-31" aria-label="Choose a day">';
  html += '<button type="button" class="icon-btn" data-act="shift-day" data-dir="1" aria-label="Next day">›</button>';
  html += '<button type="button" class="btn" data-act="jump-today">Today</button>';
  html += '</div>';
  html += '<div class="hero"><div>';
  html += '<p class="kicker">' + esc(DOW[weekday(S.date)]) + '</p>';
  html += '<h2>' + esc(MON[+S.date.slice(5, 7) - 1] + " " + (+S.date.slice(8)) + ", " + S.date.slice(0, 4)) + '</h2>';
  html += '<p class="mission">' + esc(mission) + '</p>';
  if (verse.text || verse.reference) {
    html += '<p class="verse">' + esc(verse.text || "") + (verse.reference ? ' <cite>' + esc(verse.reference) + '</cite>' : '') + '</p>';
  }
  html += '</div><div class="dial-wrap" aria-label="' + counts.pct + ' percent complete, ' + counts.done + ' of ' + counts.total + '">';
  html += dialSVG(counts.pct);
  html += '<div class="dial-label"><strong>' + counts.pct + '%</strong><span>' + counts.done + ' of ' + counts.total + '</span></div></div></div>';
  (S.config.pillars || []).forEach(function (p) {
    if (!p.habits || !p.habits.length) return;
    html += '<section><h3 class="kicker">' + esc(p.name) + '</h3><div class="habits">';
    p.habits.forEach(function (h) {
      var on = day.checks[h.id] === true;
      html += '<button type="button" class="habit" data-act="habit" data-id="' + esc(h.id) + '" aria-pressed="' + (on ? "true" : "false") + '">';
      html += '<span class="tick" aria-hidden="true"></span><span>' + esc(h.name) + '</span></button>';
    });
    html += '</div></section>';
  });
  html += '<section class="card"><h3>Top 3</h3><div class="top3" style="margin-top:10px">';
  for (var i = 0; i < 3; i++) {
    var done = day.top3_done[i] === true;
    html += '<div class="line"><button type="button" class="checkline" style="width:auto;min-width:44px;padding:8px" data-act="top-done" data-i="' + i + '" aria-pressed="' + (done ? "true" : "false") + '" aria-label="Mark priority ' + (i + 1) + ' done"><span class="tick" aria-hidden="true"></span></button>';
    html += '<input type="text" data-field="top" data-i="' + i + '" maxlength="200" value="' + esc(day.top3[i] || "") + '" aria-label="Priority ' + (i + 1) + '" placeholder="Priority ' + (i + 1) + '"></div>';
  }
  html += '</div></section>';
  html += '<section class="card"><h3>Evening</h3><div class="stack" style="margin-top:12px">';
  html += '<label class="field"><span>Where I saw God today</span><textarea data-field="saw" maxlength="4000">' + esc(day.reflection.saw_god || "") + '</textarea></label>';
  html += '<label class="field"><span>Where I fell short</span><textarea data-field="fell" maxlength="4000">' + esc(day.reflection.fell_short || "") + '</textarea></label>';
  html += '</div></section>';
  html += '<section class="card"><label class="field"><span>Note</span><textarea data-field="note" maxlength="4000">' + esc(day.note || "") + '</textarea></label></section>';
  html += '</div>';
  return html;
}

function clockMinutes(hhmm) {
  var p = hhmm.split(":");
  return (+p[0]) * 60 + (+p[1]);
}
function viewRhythm() {
  var loc = S.config.location || { name: "", lat: 0, lon: 0 };
  var sun = sunTimes(S.date, loc.lat, loc.lon);
  var rows = [];
  (S.config.timeline || []).forEach(function (item) {
    var mins = null;
    var labelTime = "";
    if (item.solar === "sunrise" && sun) { mins = sun.sunriseMin; labelTime = sun.sunrise; }
    else if (item.solar === "sunset" && sun) { mins = sun.sunsetMin; labelTime = sun.sunset; }
    else if (item.time) { mins = clockMinutes(item.time); labelTime = formatClock(mins); }
    rows.push({ mins: mins == null ? 99999 : mins, time: labelTime || "—", label: item.label, solar: item.solar });
  });
  rows.sort(function (a, b) { return a.mins - b.mins; });
  var html = '<div class="stack">';
  html += '<div><p class="kicker">Eastern Time</p><h2>' + esc(longDate(S.date)) + '</h2>';
  html += '<p class="sunline">' + esc(loc.name || "Location") ;
  if (sun) html += ' · Sunrise ' + esc(sun.sunrise) + ' · Sunset ' + esc(sun.sunset);
  else html += ' · Sun times unavailable for this location';
  html += '</p></div>';
  html += '<div class="dates">';
  html += '<button type="button" class="icon-btn" data-act="shift-day" data-dir="-1" aria-label="Previous day">‹</button>';
  html += '<input type="date" data-field="jump-date" value="' + esc(S.date) + '" min="2000-01-01" max="2100-12-31" aria-label="Choose a day">';
  html += '<button type="button" class="icon-btn" data-act="shift-day" data-dir="1" aria-label="Next day">›</button>';
  html += '<button type="button" class="btn" data-act="jump-today">Today</button></div>';
  html += '<ol class="timeline">';
  rows.forEach(function (row) {
    html += '<li><time>' + esc(row.time) + '</time><div class="rail"><i></i></div><div class="what">' + esc(row.label) + '</div></li>';
  });
  html += '</ol>';
  html += '<section class="card"><h3>Location</h3><p class="note">Sunrise and sunset use the NOAA solar calculator, shown in Eastern Time. Switch this when you move.</p>';
  html += '<div class="row" style="margin:12px 0">';
  PRESETS.forEach(function (preset, i) {
    html += '<button type="button" class="btn" data-act="preset" data-i="' + i + '">' + esc(preset.name) + '</button>';
  });
  html += '</div><div class="stack">';
  html += '<label class="field"><span>Name</span><input type="text" data-field="loc-name" maxlength="80" value="' + esc(loc.name || "") + '"></label>';
  html += '<div class="row"><label class="field grow"><span>Latitude</span><input type="number" data-field="loc-lat" step="0.0001" value="' + esc(String(loc.lat)) + '"></label>';
  html += '<label class="field grow"><span>Longitude</span><input type="number" data-field="loc-lon" step="0.0001" value="' + esc(String(loc.lon)) + '"></label></div>';
  html += '</div></section></div>';
  return html;
}

function overallPct(dates) {
  var n = 0, sum = 0;
  dates.forEach(function (date) {
    if (date > S.today) return;
    n++;
    sum += hasHistory(date) ? S.history[date] : 0;
  });
  return { pct: n ? Math.round(sum / n) : 0, elapsed: n };
}
function habitConsistency(id, dates) {
  var n = 0, hit = 0;
  dates.forEach(function (date) {
    if (date > S.today) return;
    var day = S.days[date];
    if (day && Array.isArray(day.scored) && day.scored.length && day.scored.indexOf(id) === -1) return;
    n++;
    if (day && day.checks && day.checks[id] === true) hit++;
  });
  return n ? Math.round(hit * 100 / n) : 0;
}
function trendSVG(dates) {
  var pts = [];
  dates.forEach(function (date) {
    if (date > S.today) return;
    pts.push(hasHistory(date) ? S.history[date] : 0);
  });
  if (!pts.length) return '<p class="muted">No days in this month yet.</p>';
  var w = 320, h = 80, pad = 6;
  var step = pts.length === 1 ? 0 : (w - pad * 2) / (pts.length - 1);
  var coords = pts.map(function (p, i) {
    var x = pad + i * step;
    var y = pad + (1 - Math.max(0, Math.min(100, p)) / 100) * (h - pad * 2);
    return x.toFixed(1) + "," + y.toFixed(1);
  }).join(" ");
  return '<svg class="trend" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Daily completion this month"><polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="' + coords + '"></polyline></svg>';
}
function viewMonth() {
  var dates = monthDates(S.month);
  var sum = overallPct(dates);
  var html = '<div class="stack"><div class="row" style="justify-content:space-between"><div><p class="kicker">Consistency</p><h2>' + esc(monthLabel(S.month)) + '</h2>';
  html += '<p class="note">Overall ' + sum.pct + '% across ' + sum.elapsed + ' elapsed day' + (sum.elapsed === 1 ? "" : "s") + '. A blank day counts as zero. Future days stay closed.</p></div>';
  html += '<div class="dates"><button type="button" class="icon-btn" data-act="shift-month" data-dir="-1" aria-label="Previous month">‹</button>';
  html += '<button type="button" class="icon-btn" data-act="shift-month" data-dir="1" aria-label="Next month">›</button></div></div>';
  html += '<div class="card">' + trendSVG(dates) + '</div>';
  html += '<div class="month-scroll"><table class="month"><thead><tr><th class="name"></th>';
  dates.forEach(function (date) {
    html += '<th><span class="dow">' + DOWL[weekday(date)] + '</span>' + (+date.slice(8)) + '</th>';
  });
  html += '</tr></thead><tbody>';
  (S.config.pillars || []).forEach(function (p) {
    if (!p.habits || !p.habits.length) return;
    html += '<tr class="pillar"><th class="name" colspan="' + (dates.length + 1) + '">' + esc(p.name) + '</th></tr>';
    p.habits.forEach(function (h) {
      var pct = habitConsistency(h.id, dates);
      html += '<tr><th class="name">' + esc(h.name) + ' <span class="pct">' + pct + '%</span></th>';
      dates.forEach(function (date) {
        var on = S.days[date] && S.days[date].checks && S.days[date].checks[h.id] === true;
        var future = date > S.today;
        html += '<td><button type="button" class="cell' + (on ? " on" : "") + (date === S.today ? " today" : "") + '" data-act="cell" data-id="' + esc(h.id) + '" data-date="' + date + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + esc(h.name + ", " + longDate(date) + (on ? ", kept" : ", not kept")) + '"' + (future ? " disabled" : "") + '></button></td>';
      });
      html += '</tr>';
    });
  });
  html += '</tbody></table></div></div>';
  return html;
}

function heatWeeks(year) {
  var start = year + "-01-01";
  var end = year + "-12-31";
  var cursor = sundayOnOrBefore(start);
  var weeks = [];
  var guard = 0;
  while (cursor <= end && guard < 60) {
    var week = [];
    for (var i = 0; i < 7; i++) { week.push(cursor); cursor = addDays(cursor, 1); }
    weeks.push(week);
    guard++;
  }
  return weeks;
}
function heatClass(date, year) {
  if (date.slice(0, 4) !== String(year)) return "heat out";
  if (date > S.today) return "heat future";
  if (!hasHistory(date)) return "heat h0";
  var pct = S.history[date];
  if (pct >= 80) return "heat h3";
  if (pct >= 50) return "heat h2";
  if (pct > 0) return "heat h1";
  return "heat h0";
}
function viewCompound() {
  var stats = streakStats(S.history, S.today);
  var weeks = heatWeeks(S.year);
  var html = '<div class="stack">';
  html += '<div><p class="kicker">Compound</p><h2>Faithfulness</h2>';
  html += '<p class="note">A day is faithful at 80% or more of that day’s non-negotiables. The streak runs through today when today has reached 80%, otherwise through yesterday. Removing a habit later does not rewrite a day already saved.</p></div>';
  html += '<div class="stats">';
  html += '<div class="stat"><span>Current streak</span><b>' + stats.current + '</b><span>' + (stats.current === 1 ? "day" : "days") + '</span></div>';
  html += '<div class="stat"><span>Longest streak</span><b>' + stats.longest + '</b><span>' + (stats.longest === 1 ? "day" : "days") + '</span></div>';
  html += '<div class="stat"><span>Days faithful</span><b>' + stats.faithful + '</b><span>at 80% or more</span></div>';
  html += '</div>';
  html += '<section class="card"><div class="subhead"><h3>' + S.year + '</h3><div class="dates">';
  html += '<button type="button" class="icon-btn" data-act="shift-year" data-dir="-1" aria-label="Previous year">‹</button>';
  html += '<button type="button" class="icon-btn" data-act="shift-year" data-dir="1" aria-label="Next year">›</button></div></div>';
  html += '<div class="heat-scroll"><table class="heat"><tbody>';
  for (var dow = 0; dow < 7; dow++) {
    html += '<tr>';
    weeks.forEach(function (week) {
      var date = week[dow];
      var cls = heatClass(date, S.year);
      var pct = hasHistory(date) ? S.history[date] + "%" : "no record";
      var label = date.slice(0, 4) === String(S.year) ? longDate(date) + ", " + pct : "";
      html += '<td><button type="button" class="' + cls + '" data-act="heat" data-date="' + date + '" aria-label="' + esc(label || "Outside this year") + '"></button></td>';
    });
    html += '</tr>';
  }
  html += '</tbody></table></div>';
  html += '<div class="legend" style="margin-top:10px"><span>None</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><span>80%+</span></div>';
  if (S.heatDate && S.heatDate.slice(0, 4) === String(S.year)) {
    var shown = hasHistory(S.heatDate) ? S.history[S.heatDate] + "% complete" : "No record";
    html += '<p class="note">' + esc(longDate(S.heatDate)) + " · " + esc(shown) + '</p>';
  }
  html += '</section>';
  html += '<section><div class="subhead"><h3>Ninety-day objectives</h3></div>';
  html += '<p class="note">One season at a time, by pillar. These are not part of the daily percentage.</p>';
  (S.config.pillars || []).forEach(function (p) {
    var list = (S.config.objectives || []).filter(function (o) { return o.pillar_id === p.id; });
    html += '<div class="card" style="margin-top:12px"><div class="subhead"><h3>' + esc(p.name) + '</h3>';
    html += '<button type="button" class="btn" data-act="add-objective" data-pillar="' + esc(p.id) + '">Add</button></div>';
    if (!list.length) html += '<p class="muted">None yet.</p>';
    list.forEach(function (o) {
      html += '<div class="action"><button type="button" class="checkline" style="width:auto;min-width:44px;padding:8px" data-act="toggle-objective" data-id="' + esc(o.id) + '" aria-pressed="' + (o.done ? "true" : "false") + '" aria-label="Mark objective done"><span class="tick" aria-hidden="true"></span></button>';
      html += '<input type="text" data-field="objective-text" data-id="' + esc(o.id) + '" maxlength="300" value="' + esc(o.text) + '" aria-label="Objective">';
      html += '<button type="button" class="btn danger" data-act="remove-objective" data-id="' + esc(o.id) + '">Remove</button></div>';
    });
    html += '</div>';
  });
  html += '</section></div>';
  return html;
}

function activePair() {
  if (!S.openArea || !S.openProject || !S.config) return null;
  var area = findById(S.config.projects, S.openArea);
  var proj = area && findById(area.projects, S.openProject);
  if (!area || !proj) {
    S.openArea = "";
    S.openProject = "";
    return null;
  }
  return { area: area, proj: proj };
}
function activeProject() {
  var pair = activePair();
  return pair ? pair.proj : null;
}
function ownerClass(name) {
  var key = String(name || "").toLowerCase();
  if (key === "you") return "you";
  if (key === "both") return "both";
  if (key === "cody") return "cody";
  if (key === "projy") return "projy";
  return "other";
}
function paintOwner(input, name) {
  input.className = "owner-select" + (name ? " " + ownerClass(name) : "");
}
function ownerSelect(field, owner, attrs) {
  var names = ["You", "Cody", "Projy", "Both"];
  var html = '<select class="owner-select' + (owner ? " " + ownerClass(owner) : "") + '" data-field="' + field + '"' + attrs + ' aria-label="Owner">';
  html += '<option value="">Owner</option>';
  var known = !owner;
  for (var i = 0; i < names.length; i++) {
    if (names[i] === owner) known = true;
    html += "<option" + (names[i] === owner ? " selected" : "") + ">" + names[i] + "</option>";
  }
  if (owner && !known) html += "<option selected>" + esc(owner) + "</option>";
  html += "</select>";
  return html;
}
function orderedSteps(proj) {
  return (proj.steps || []).slice().sort(function (a, b) { return a.num - b.num; });
}
function orderedChanges(proj) {
  return (proj.changes || []).map(function (c, i) { return { c: c, i: i }; }).sort(function (a, b) {
    if (a.c.date === b.c.date) return b.i - a.i;
    return a.c.date < b.c.date ? 1 : -1;
  }).map(function (row) { return row.c; });
}
function orderedIdeas(proj) {
  return (proj.ideas || []).slice().sort(function (a, b) {
    var as = a.created_at || "";
    var bs = b.created_at || "";
    if (as === bs) return 0;
    return as < bs ? 1 : -1;
  });
}
function shortDate(iso) {
  if (!parseDate(iso)) return iso || "";
  return MON[+iso.slice(5, 7) - 1].slice(0, 3) + " " + (+iso.slice(8));
}
function shortStamp(iso) {
  var ms = Date.parse(iso || "");
  if (ms !== ms) return "";
  try {
    return new Date(ms).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch (e) {
    return shortDate(String(iso || "").slice(0, 10));
  }
}
function onToggle(e) {
  var node = e.target;
  if (!node || !node.getAttribute) return;
  var drawer = node.getAttribute("data-drawer");
  if (drawer) S.drawers[drawer] = !!node.open;
  if (node.classList && node.classList.contains("it")) {
    var rowId = node.getAttribute("data-id");
    if (!rowId) return;
    if (node.open) S.openRows[rowId] = true;
    else delete S.openRows[rowId];
  }
}
function barHtml(label, done, total) {
  var max = total || 0;
  var now = done || 0;
  var pct = max ? Math.round(now / max * 100) : 0;
  return '<div class="gate"><div class="gate-row"><span>' + esc(label) + '</span><span>' + now + "/" + max + '</span></div><div class="bar" role="progressbar" aria-label="' + esc(label) + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + now + '"><i style="width:' + pct + '%"></i></div></div>';
}
function countsHtml(stats) {
  var html = '<div class="counts" aria-live="polite">';
  html += '<span><b>' + stats.stepsDone + " / " + stats.stepsTotal + "</b> steps done</span>";
  html += '<span><b>' + stats.openBefore + "</b> open before launch</span>";
  html += '<span><b>' + stats.openAfter + "</b> open after launch</span>";
  if (stats.openGeneral) html += '<span><b>' + stats.openGeneral + "</b> other open</span>";
  html += '<span><b>' + stats.sessionDone + " / " + stats.sessionTotal + "</b> this session</span>";
  html += "</div>";
  return html;
}
function segButtons(act, current, values, labels, aria) {
  var html = '<div class="seg" role="group" aria-label="' + esc(aria) + '">';
  for (var i = 0; i < values.length; i++) {
    var value = values[i];
    html += '<button type="button" data-act="' + act + '" data-kind="' + esc(value) + '" aria-pressed="' + (value === current ? "true" : "false") + '">' + esc(labels[value] || value) + "</button>";
  }
  html += "</div>";
  return html;
}
function kindLabels() {
  return { all: "All", task: "Tasks", decision: "Decisions", fix: "Fixes", question: "Questions" };
}
function ideaFilterLabels() {
  var labels = { all: "All", archived: "Archived" };
  for (var i = 0; i < ROADMAP.ideaTypes.length; i++) labels[ROADMAP.ideaTypes[i]] = ROADMAP.ideaTypeLabel[ROADMAP.ideaTypes[i]];
  return labels;
}
function summaryLine(proj) {
  var stats = projectBriefStats(proj);
  var bits = [];
  if (stats.phase) bits.push(stats.phase);
  else if (stats.currentTitle) bits.push(stats.currentTitle);
  if (stats.stepsTotal) bits.push("Roadmap " + stats.stepsDone + "/" + stats.stepsTotal);
  else bits.push("No roadmap yet");
  if (stats.openItems) bits.push(stats.openItems + (stats.openItems === 1 ? " open item" : " open items"));
  var next = "";
  var actions = proj.actions || [];
  for (var i = 0; i < actions.length; i++) {
    if (!actions[i].done) { next = actions[i].text; break; }
  }
  if (next) bits.push("Next: " + next);
  else if (!stats.openItems && stats.sessionTotal) bits.push(stats.sessionDone + "/" + stats.sessionTotal + " session");
  return bits.join(" · ");
}
function taskRow(areaId, proj, task) {
  var owner = task.owner || "";
  var html = '<div class="task' + (task.done ? " done" : "") + '">';
  html += '<button type="button" class="checkline" data-act="toggle-action" data-area="' + esc(areaId) + '" data-project="' + esc(proj.id) + '" data-id="' + esc(task.id) + '" aria-pressed="' + (task.done ? "true" : "false") + '" aria-label="Mark task done"><span class="tick" aria-hidden="true"></span></button>';
  html += '<div class="task-main">';
  html += '<input type="text" data-field="action-text" data-area="' + esc(areaId) + '" data-project="' + esc(proj.id) + '" data-id="' + esc(task.id) + '" maxlength="200" value="' + esc(task.text) + '" aria-label="Task">';
  html += '<input type="text" data-field="action-hint" data-area="' + esc(areaId) + '" data-project="' + esc(proj.id) + '" data-id="' + esc(task.id) + '" maxlength="160" value="' + esc(task.hint || "") + '" placeholder="Hint" aria-label="Hint">';
  html += '</div><div class="task-side">';
  html += ownerSelect("action-owner", owner, ' data-area="' + esc(areaId) + '" data-project="' + esc(proj.id) + '" data-id="' + esc(task.id) + '"');
  html += '<button type="button" class="btn danger" data-act="remove-action" data-area="' + esc(areaId) + '" data-project="' + esc(proj.id) + '" data-id="' + esc(task.id) + '">Remove</button>';
  html += "</div></div>";
  return html;
}
function stepOptions(proj, item) {
  var html = '<label class="field"><span>Step</span><select data-field="item-step" data-id="' + esc(item.id) + '" aria-label="Roadmap step"><option value="">No step</option>';
  orderedSteps(proj).forEach(function (step) {
    html += '<option value="' + esc(step.id) + '"' + (item.step_id === step.id ? " selected" : "") + ">Step " + step.num + " · " + esc(step.title) + "</option>";
  });
  html += "</select></label>";
  return html;
}
function choiceSelect(field, id, label, values, labels, current) {
  var html = '<label class="field"><span>' + esc(label) + '</span><select data-field="' + field + '" data-id="' + esc(id) + '" aria-label="' + esc(label) + '">';
  for (var i = 0; i < values.length; i++) {
    var value = values[i];
    html += '<option value="' + esc(value) + '"' + (value === current ? " selected" : "") + ">" + esc(labels[value] || value) + "</option>";
  }
  html += "</select></label>";
  return html;
}
function itemRow(proj, item) {
  var owner = item.owner || "";
  var html = '<details class="it' + (item.done ? " done" : "") + '" data-id="' + esc(item.id) + '"' + (S.openRows[item.id] ? " open" : "") + ">";
  html += '<summary><span class="it-kind">' + esc(ROADMAP.kindLabel[item.kind] || item.kind) + '</span><span class="it-title">' + esc(item.title) + '</span><span class="it-meta">';
  if (owner) html += '<span class="who ' + ownerClass(owner) + '">' + esc(owner) + "</span>";
  html += '</span></summary><div class="it-body">';
  html += '<input type="text" data-field="item-title" data-id="' + esc(item.id) + '" maxlength="160" value="' + esc(item.title) + '" aria-label="Item title">';
  html += '<textarea data-field="item-detail" data-id="' + esc(item.id) + '" maxlength="800" aria-label="Item detail" placeholder="Detail">' + esc(item.detail || "") + "</textarea>";
  html += '<div class="row">';
  html += choiceSelect("item-kind", item.id, "Kind", ROADMAP.kinds, ROADMAP.kindLabel, item.kind);
  html += choiceSelect("item-group", item.id, "When", ROADMAP.groups, ROADMAP.groupLabel, item.group);
  html += stepOptions(proj, item);
  html += '</div><div class="task-side">';
  html += ownerSelect("item-owner", owner, ' data-id="' + esc(item.id) + '"');
  html += '<button type="button" class="checkline slim" data-act="toggle-item" data-id="' + esc(item.id) + '" aria-pressed="' + (item.done ? "true" : "false") + '"><span class="tick" aria-hidden="true"></span><span>' + (item.done ? "Done" : "Mark done") + "</span></button>";
  html += '<button type="button" class="btn danger" data-act="remove-item" data-id="' + esc(item.id) + '">Remove</button>';
  html += "</div></div></details>";
  return html;
}
function stepBarHtml(proj, steps) {
  var step = null;
  for (var i = 0; i < steps.length; i++) if (steps[i].id === S.stepFilter) step = steps[i];
  if (!step) return '<div class="stepbar"><p class="note" style="margin:0">Tap a step to filter open items and update its status.</p></div>';
  var open = selectProjectItems(proj, { stepId: step.id, kind: "all", done: false }).length;
  var html = '<div class="stepbar"><span class="faint">Step ' + step.num + '</span>';
  html += '<input type="text" class="grow" data-field="step-title" data-id="' + esc(step.id) + '" maxlength="80" value="' + esc(step.title) + '" aria-label="Step title">';
  html += '<span class="faint">' + open + " open</span>";
  html += '<select data-field="step-status" data-id="' + esc(step.id) + '" aria-label="Step status">';
  for (var n = 0; n < ROADMAP.stepStatus.length; n++) {
    var key = ROADMAP.stepStatus[n];
    html += '<option value="' + key + '"' + (key === step.status ? " selected" : "") + ">" + esc(ROADMAP.stepStatusLabel[key]) + "</option>";
  }
  html += "</select>";
  html += '<button type="button" class="btn" data-act="cycle-step" data-id="' + esc(step.id) + '">Cycle</button>';
  html += '<button type="button" class="icon-btn" data-act="move-step" data-id="' + esc(step.id) + '" data-dir="-1" aria-label="Move step earlier"' + (steps[0].id === step.id ? " disabled" : "") + ">‹</button>";
  html += '<button type="button" class="icon-btn" data-act="move-step" data-id="' + esc(step.id) + '" data-dir="1" aria-label="Move step later"' + (steps[steps.length - 1].id === step.id ? " disabled" : "") + ">›</button>";
  html += '<button type="button" class="btn danger" data-act="remove-step" data-id="' + esc(step.id) + '">Remove</button>';
  html += '<button type="button" class="linkish" data-act="clear-step">Clear filter</button></div>';
  html += '<textarea class="compact" data-field="step-detail" data-id="' + esc(step.id) + '" maxlength="400" aria-label="Step detail" placeholder="Step detail">' + esc(step.detail || "") + "</textarea>";
  return html;
}
function roadmapHtml(proj) {
  var steps = orderedSteps(proj);
  var stats = projectBriefStats(proj);
  var here = {};
  (stats.hereIds || []).forEach(function (id) { here[id] = true; });
  var html = '<section class="stack" aria-labelledby="road-h"><div class="head-row"><h3 id="road-h">Roadmap</h3><div class="row">';
  html += '<button type="button" class="btn" data-act="open-idea" data-ctx="Roadmap">+ Note idea</button>';
  html += '<button type="button" class="btn" data-act="add-step">Add step</button></div></div>';
  if (!steps.length) html += '<p class="empty">No roadmap steps yet. Add the first step to track the path.</p>';
  else {
    html += '<div class="road-scroll"><div class="road">';
    steps.forEach(function (step) {
      var cls = "step-cell " + (step.status === "in_progress" ? "in_progress" : step.status);
      if (S.stepFilter === step.id) cls += " sel";
      var label = "Step " + step.num + ": " + step.title + ". " + (ROADMAP.stepStatusLabel[step.status] || "");
      html += '<div class="step-col"><button type="button" class="' + cls + '" data-act="pick-step" data-id="' + esc(step.id) + '" aria-pressed="' + (S.stepFilter === step.id ? "true" : "false") + '" aria-label="' + esc(label) + '">';
      html += '<span class="n">' + step.num + '</span><span class="l">' + esc(step.title) + "</span></button>";
      if (here[step.id]) html += '<div class="here">You are here</div>';
      html += "</div>";
    });
    html += '</div></div><div class="road-legend"><span><i class="sw done"></i>Done</span><span><i class="sw prog"></i>In progress</span><span><i class="sw todo"></i>Not started</span></div>';
  }
  html += stepBarHtml(proj, steps);
  html += "</section>";
  return html;
}
function sessionHtml(area, proj, stats) {
  var html = '<section class="card current stack" aria-labelledby="session-h"><div class="head-row"><h3 id="session-h">Current session</h3>';
  html += '<button type="button" class="btn" data-act="open-idea" data-ctx="Current session">+ Note idea</button></div>';
  html += '<input type="text" class="quiet" data-field="session-note" maxlength="160" value="' + esc(proj.session_note || "") + '" placeholder="Session note" aria-label="Session note">';
  html += '<p class="note" style="margin:0">These checks stay on the project. They do not change today’s percentage.</p>';
  var actions = proj.actions || [];
  if (!actions.length) html += '<p class="muted">No tasks in this session yet.</p>';
  else {
    html += "<div>";
    actions.forEach(function (task) { html += taskRow(area.id, proj, task); });
    html += "</div>";
  }
  html += '<button type="button" class="btn" data-act="add-action" data-area="' + esc(area.id) + '" data-project="' + esc(proj.id) + '">Add task</button>';
  html += barHtml("This session", stats.sessionDone, stats.sessionTotal);
  html += "</section>";
  return html;
}
function openItemsHtml(proj) {
  var kind = S.kindFilter || "all";
  var stepId = S.stepFilter || "";
  var open = selectProjectItems(proj, { stepId: stepId, kind: kind, done: false });
  var groups = groupOpenItems(open);
  var html = '<section class="stack" aria-labelledby="items-h"><div class="head-row"><h3 id="items-h">Open items</h3><div class="row">';
  html += '<button type="button" class="btn" data-act="open-idea" data-ctx="Open items">+ Note idea</button>';
  html += '<button type="button" class="btn" data-act="add-item">Add item</button></div></div>';
  html += segButtons("kind-filter", kind, ["all"].concat(ROADMAP.kinds), kindLabels(), "Kind");
  if (stepId) {
    var step = findById(proj.steps || [], stepId);
    var name = step ? "step " + step.num + " · " + step.title : "this step";
    html += '<div class="stepbar filter-note"><span>Showing ' + esc(name) + '</span><button type="button" class="linkish" data-act="clear-step">Clear filter</button></div>';
  }
  if (!open.length) html += '<p class="empty">' + (proj.items && proj.items.length ? "Nothing open for this filter." : "No open items yet. Add a task, decision, fix, or question.") + "</p>";
  else {
    html += '<div class="stack">';
    groups.forEach(function (group) {
      html += '<div class="group"><span class="kicker">' + esc(group.label) + " · " + group.items.length + '</span><div class="list">';
      group.items.forEach(function (item) { html += itemRow(proj, item); });
      html += "</div></div>";
    });
    html += "</div>";
  }
  html += "</section>";
  return html;
}
function doneDrawer(proj) {
  var done = selectProjectItems(proj, { stepId: S.stepFilter || "", kind: S.kindFilter || "all", done: true });
  var aside = String(done.length) + (S.stepFilter ? " in this step" : "");
  var html = '<details class="drawer" data-drawer="done"' + (S.drawers.done ? " open" : "") + ">";
  html += '<summary><h3>Done</h3><span class="aside">' + esc(aside) + "</span></summary>";
  if (!done.length) html += '<p class="muted">Nothing done yet.</p>';
  else {
    html += '<div class="list">';
    done.forEach(function (item) { html += itemRow(proj, item); });
    html += "</div>";
  }
  html += "</details>";
  return html;
}
function changesDrawer(proj) {
  var changes = orderedChanges(proj);
  var aside = changes.length ? "last " + shortDate(changes[0].date) : "";
  var html = '<details class="drawer" data-drawer="log"' + (S.drawers.log ? " open" : "") + ">";
  html += '<summary><h3>Recent changes</h3><span class="aside">' + esc(aside) + "</span></summary>";
  html += '<div class="row"><input type="date" data-field="change-date" value="' + esc(S.today || "") + '" min="2000-01-01" max="2100-12-31" aria-label="Change date">';
  html += '<input type="text" class="grow" data-field="change-text" maxlength="300" placeholder="What changed" aria-label="Change">';
  html += '<button type="button" class="btn" data-act="add-change">Log</button></div>';
  if (!changes.length) html += '<p class="muted">Changes you log show up here.</p>';
  else {
    html += '<ol class="log">';
    changes.forEach(function (change) {
      html += '<li><time datetime="' + esc(change.date) + '">' + esc(shortDate(change.date)) + "</time><span>" + esc(change.text) + '</span><button type="button" class="linkish" data-act="remove-change" data-id="' + esc(change.id) + '">Remove</button></li>';
    });
    html += "</ol>";
  }
  html += "</details>";
  return html;
}
function ideaVisible(idea) {
  if (S.ideaFilter === "archived") return idea.archived === true;
  if (idea.archived === true) return false;
  if (!S.ideaFilter || S.ideaFilter === "all") return true;
  return idea.type === S.ideaFilter;
}
function ideaBank(proj) {
  var ideas = orderedIdeas(proj).filter(ideaVisible);
  var activeCount = 0;
  (proj.ideas || []).forEach(function (idea) { if (idea.archived !== true) activeCount++; });
  var html = '<section class="card stack" aria-labelledby="bank-h"><div class="head-row"><h3 id="bank-h">Idea bank';
  if (activeCount) html += ' <span class="faint">· ' + activeCount + "</span>";
  html += '</h3><button type="button" class="btn" data-act="open-idea" data-ctx="General">+ Note idea</button></div>';
  html += segButtons("idea-filter", S.ideaFilter || "all", ["all"].concat(ROADMAP.ideaTypes, ["archived"]), ideaFilterLabels(), "Idea type");
  if (!ideas.length) html += '<p class="empty">No ideas yet. Use + Note idea and it lands here.</p>';
  else {
    html += '<ul class="ideas">';
    ideas.forEach(function (idea) {
      var type = ROADMAP.ideaTypeLabel[idea.type] ? idea.type : "idea";
      html += '<li class="idea"><div class="idea-top"><span class="tag ' + type + '">' + esc(ROADMAP.ideaTypeLabel[type] || type) + '</span><span class="row">';
      if (idea.archived === true) html += '<button type="button" class="linkish" data-act="restore-idea" data-id="' + esc(idea.id) + '">Restore</button>';
      else html += '<button type="button" class="linkish" data-act="archive-idea" data-id="' + esc(idea.id) + '">Archive</button>';
      html += '<button type="button" class="linkish" data-act="remove-idea" data-id="' + esc(idea.id) + '">Delete</button></span></div>';
      html += "<p>" + esc(idea.text) + "</p>";
      var meta = [];
      if (idea.context) meta.push("From " + idea.context);
      var when = shortStamp(idea.created_at);
      if (when) meta.push(when);
      if (meta.length) html += '<span class="faint">' + esc(meta.join(" · ")) + "</span>";
      html += "</li>";
    });
    html += "</ul>";
  }
  html += "</section>";
  return html;
}
function ideaSheet() {
  if (!S.sheetOpen) return "";
  var html = '<div class="scrim" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet-in">';
  html += '<h3 id="sheet-title">Note an idea</h3>';
  html += '<textarea id="idea-text" data-field="idea-text" maxlength="2000" placeholder="What did you notice or think of?" aria-label="Idea">' + esc(S.ideaText || "") + "</textarea>";
  if (S.sheetError) html += '<p class="banner" id="sheet-err">' + esc(S.sheetError) + "</p>";
  html += '<div class="seg" role="group" aria-label="Type">';
  for (var i = 0; i < ROADMAP.ideaTypes.length; i++) {
    var type = ROADMAP.ideaTypes[i];
    html += '<button type="button" data-act="idea-type" data-type="' + type + '" aria-pressed="' + (S.ideaType === type ? "true" : "false") + '">' + esc(ROADMAP.ideaTypeLabel[type]) + "</button>";
  }
  html += '</div><label class="field"><span>From</span><select data-field="idea-context" aria-label="Context">';
  for (var c = 0; c < ROADMAP.ideaContexts.length; c++) {
    var ctx = ROADMAP.ideaContexts[c];
    html += '<option value="' + esc(ctx) + '"' + (ctx === S.ideaContext ? " selected" : "") + ">" + esc(ctx) + "</option>";
  }
  html += '</select></label><div class="row" style="justify-content:flex-end">';
  html += '<button type="button" class="btn" data-act="close-sheet">Cancel</button>';
  html += '<button type="button" class="btn primary" data-act="save-idea">Save idea</button></div></div></div>';
  return html;
}
function showSheetError(message) {
  S.sheetError = message;
  S.focusSheet = true;
  S.sheetOpen = true;
  setStatus("error", message);
  render();
}
function saveIdea() {
  var proj = activeProject();
  if (!proj) return;
  var text = String(S.ideaText || "").trim();
  if (!text) { showSheetError("Write the idea first"); return; }
  if (text.length > 2000) { showSheetError("Idea is too long"); return; }
  proj.ideas = proj.ideas || [];
  if (proj.ideas.length >= 50) { showSheetError("The idea bank is full. Delete one, then save."); return; }
  var type = ROADMAP.ideaTypes.indexOf(S.ideaType) >= 0 ? S.ideaType : "idea";
  var context = ROADMAP.ideaContexts.indexOf(S.ideaContext) >= 0 ? S.ideaContext : "General";
  proj.ideas.push({ id: nid("i"), text: text, type: type, context: context, created_at: new Date().toISOString() });
  S.ideaText = "";
  S.ideaType = "idea";
  S.ideaContext = "General";
  S.sheetError = "";
  S.sheetOpen = false;
  saveConfigSoon(true);
  render();
}
function addStep() {
  var proj = activeProject();
  if (!proj) return;
  var steps = proj.steps || [];
  if (steps.length >= 24) { setStatus("error", "Too many roadmap steps"); return; }
  var num = 1;
  for (var i = 0; i < steps.length; i++) if (steps[i].num >= num) num = steps[i].num + 1;
  var stepId = nid("s");
  steps.push({ id: stepId, num: num, title: "New step", status: "todo" });
  proj.steps = steps;
  S.stepFilter = stepId;
  saveConfigSoon(true);
  render();
}
function removeStep(id) {
  var proj = activeProject();
  if (!proj) return;
  proj.steps = (proj.steps || []).filter(function (step) { return step.id !== id; });
  (proj.items || []).forEach(function (item) { if (item.step_id === id) delete item.step_id; });
  if (S.stepFilter === id) S.stepFilter = "";
  saveConfigSoon(true);
  render();
}
function moveStep(id, dir) {
  var proj = activeProject();
  if (!proj) return;
  var steps = orderedSteps(proj);
  var index = -1;
  for (var n = 0; n < steps.length; n++) if (steps[n].id === id) index = n;
  var next = index + dir;
  if (index < 0 || next < 0 || next >= steps.length) return;
  var tmp = steps[index].num;
  steps[index].num = steps[next].num;
  steps[next].num = tmp;
  proj.steps = steps;
  saveConfigSoon(true);
  render();
}
function cycleStep(id) {
  var proj = activeProject();
  var step = proj && findById(proj.steps, id);
  if (!step) return;
  step.status = nextStepStatus(step.status);
  saveConfigSoon(true);
  render();
}
function addItem() {
  var proj = activeProject();
  if (!proj) return;
  proj.items = proj.items || [];
  if (proj.items.length >= 50) { setStatus("error", "Too many open items"); return; }
  var kind = "task";
  if (S.kindFilter && ROADMAP.kinds.indexOf(S.kindFilter) >= 0) kind = S.kindFilter;
  var item = { id: nid("m"), title: "New item", kind: kind, group: "general", done: false };
  if (S.stepFilter && findById(proj.steps, S.stepFilter)) item.step_id = S.stepFilter;
  proj.items.push(item);
  S.openRows[item.id] = true;
  saveConfigSoon(true);
  render();
}
function addChange() {
  var proj = activeProject();
  if (!proj) return;
  var dateEl = document.querySelector("[data-field='change-date']");
  var textEl = document.querySelector("[data-field='change-text']");
  var date = dateEl ? dateEl.value : "";
  var text = textEl ? String(textEl.value || "").trim() : "";
  if (!parseDate(date)) { setStatus("error", "Change date must be a real day"); return; }
  if (!text) { setStatus("error", "Write the change first"); return; }
  if (text.length > 300) { setStatus("error", "Change is too long"); return; }
  proj.changes = proj.changes || [];
  if (proj.changes.length >= 40) { setStatus("error", "Too many recent changes"); return; }
  proj.changes.push({ id: nid("c"), date: date, text: text });
  S.drawers.log = true;
  saveConfigSoon(true);
  render();
}
function viewAreas() {
  var html = '<div class="stack"><div><p class="kicker">Work</p><h2>Projects</h2><p class="note">Areas and the projects inside them. Open a project for its roadmap, session, and idea bank. Checking a project task does not change today’s percentage.</p></div>';
  (S.config.projects || []).forEach(function (area, ai) {
    html += '<section class="card"><div class="head-row"><input type="text" class="grow" data-field="area-name" data-id="' + esc(area.id) + '" maxlength="80" value="' + esc(area.name) + '" aria-label="Area name">';
    html += '<div class="row">';
    html += '<button type="button" class="icon-btn" data-act="move-area" data-id="' + esc(area.id) + '" data-dir="-1" aria-label="Move area up"' + (ai === 0 ? " disabled" : "") + ">↑</button>";
    html += '<button type="button" class="icon-btn" data-act="move-area" data-id="' + esc(area.id) + '" data-dir="1" aria-label="Move area down"' + (ai === S.config.projects.length - 1 ? " disabled" : "") + ">↓</button>";
    html += '<button type="button" class="btn danger" data-act="remove-area" data-id="' + esc(area.id) + '">Remove</button></div></div>';
    if (!area.projects || !area.projects.length) html += '<p class="muted">No projects yet.</p>';
    (area.projects || []).forEach(function (proj, pi) {
      var stats = projectBriefStats(proj);
      html += '<div class="card" style="margin-top:10px;box-shadow:none"><div class="head-row">';
      html += '<input type="text" class="grow" data-field="project-name" data-area="' + esc(area.id) + '" data-id="' + esc(proj.id) + '" maxlength="120" value="' + esc(proj.name) + '" aria-label="Project name">';
      html += '<div class="row">';
      html += '<button type="button" class="icon-btn" data-act="move-project" data-area="' + esc(area.id) + '" data-id="' + esc(proj.id) + '" data-dir="-1" aria-label="Move project up"' + (pi === 0 ? " disabled" : "") + ">↑</button>";
      html += '<button type="button" class="icon-btn" data-act="move-project" data-area="' + esc(area.id) + '" data-id="' + esc(proj.id) + '" data-dir="1" aria-label="Move project down"' + (pi === area.projects.length - 1 ? " disabled" : "") + ">↓</button>";
      html += '<button type="button" class="btn" data-act="open-project" data-area="' + esc(area.id) + '" data-id="' + esc(proj.id) + '" aria-label="Open roadmap for ' + esc(proj.name) + '">Open</button>';
      html += '<button type="button" class="btn danger" data-act="remove-project" data-area="' + esc(area.id) + '" data-id="' + esc(proj.id) + '">Remove</button></div></div>';
      html += '<p class="note">' + esc(summaryLine(proj)) + "</p>";
      if (stats.stepsTotal) {
        var pct = Math.round(stats.stepsDone / stats.stepsTotal * 100);
        html += '<div class="bar mini-bar" role="progressbar" aria-label="Roadmap progress" aria-valuemin="0" aria-valuemax="' + stats.stepsTotal + '" aria-valuenow="' + stats.stepsDone + '"><i style="width:' + pct + '%"></i></div>';
      }
      html += "</div>";
    });
    html += '<button type="button" class="btn" style="margin-top:12px" data-act="add-project" data-area="' + esc(area.id) + '">Add project</button></section>';
  });
  html += '<button type="button" class="btn" data-act="add-area">Add area</button></div>';
  return html;
}

function viewDirectory() {
  var groups = Array.isArray(S.config.directory) ? S.config.directory : [];
  var html = '<div class="stack"><div><p class="kicker">Org view</p><h2>Bot Directory</h2><p class="note">Each bot, its role, and the project it serves.</p></div>';
  if (!groups.length) html += '<section class="card"><p class="muted">No bots listed yet.</p></section>';
  groups.forEach(function (g) {
    var bots = Array.isArray(g.bots) ? g.bots : [];
    html += '<section class="card"><details class="dir-group" open><summary><span>' + esc(g.heading) + '</span><span class="pct">' + bots.length + '</span></summary>';
    html += '<ul class="dir-list">';
    bots.forEach(function (b) {
      html += '<li class="dir-bot"><div class="dir-head"><span class="dir-name">' + esc(b.name) + '</span>';
      if (b.status) html += '<span class="dir-tag">' + esc(b.status) + '</span>';
      html += '</div>';
      html += '<p class="dir-role">' + esc(b.role) + '</p>';
      if (b.project) html += '<p class="dir-project">Project: <b>' + esc(b.project) + '</b></p>';
      if (b.note) html += '<p class="dir-note">' + esc(b.note) + '</p>';
      if (b.link) {
        var linkStr = String(b.link); var safe = linkStr.indexOf("grokbot://") === 0 || linkStr.indexOf("https://") === 0;
        html += '<p class="dir-note" style="margin-bottom:0">Template link (copy if it does not open):</p>';
        html += safe ? '<a class="dir-link" href="' + esc(b.link) + '">' + esc(b.link) + '</a>' : '<code class="dir-link">' + esc(b.link) + '</code>';
      }
      html += '</li>';
    });
    if (!bots.length) html += '<li class="muted">No bots in this group.</li>';
    html += '</ul></details></section>';
  });
  html += '</div>';
  return html;
}

function viewBrief(area, proj) {
  var stats = projectBriefStats(proj);
  var html = '<div class="stack brief"><div><button type="button" class="btn" data-act="close-project">Back</button></div><div class="stack">';
  html += '<input type="text" class="quiet phase" data-field="phase" maxlength="80" value="' + esc(proj.phase || "") + '" placeholder="Phase" aria-label="Phase">';
  html += '<input type="text" class="quiet title" data-field="project-name" data-area="' + esc(area.id) + '" data-id="' + esc(proj.id) + '" maxlength="120" value="' + esc(proj.name) + '" aria-label="Project name">';
  html += '<div class="brief-meta">';
  html += '<input type="text" class="quiet" data-field="subtitle" maxlength="140" value="' + esc(proj.subtitle || "") + '" placeholder="Subtitle" aria-label="Subtitle">';
  html += '<input type="text" class="quiet chip-input" data-field="target" maxlength="48" value="' + esc(proj.target || "") + '" placeholder="Target" aria-label="Target">';
  html += "</div>";
  html += barHtml("Roadmap", stats.stepsDone, stats.stepsTotal);
  html += countsHtml(stats);
  html += "</div>";
  html += roadmapHtml(proj);
  html += sessionHtml(area, proj, stats);
  html += openItemsHtml(proj);
  html += doneDrawer(proj);
  html += changesDrawer(proj);
  html += ideaBank(proj);
  html += '<button type="button" class="fab" data-act="open-idea" data-ctx="General" aria-label="Note idea">+ Note idea</button>';
  html += ideaSheet();
  html += "</div>";
  return html;
}
function viewProjects() {
  var pair = activePair();
  if (pair) return viewBrief(pair.area, pair.proj);
  return viewAreas();
}
function viewSunday() {
  var rev = S.reviews[S.week] || { wins: "", slipped: "", next_focus: "" };
  var keys = Object.keys(S.reviews).sort().reverse();
  var html = '<div class="stack"><div><p class="kicker">Sunday review</p><h2>Week of ' + esc(MON[+S.week.slice(5, 7) - 1] + " " + (+S.week.slice(8))) + '</h2>';
  html += '<p class="note">' + esc(longDate(S.week)) + '</p></div>';
  html += '<div class="dates"><button type="button" class="icon-btn" data-act="shift-week" data-dir="-1" aria-label="Previous Sunday">‹</button>';
  html += '<button type="button" class="icon-btn" data-act="shift-week" data-dir="1" aria-label="Next Sunday">›</button>';
  html += '<button type="button" class="btn" data-act="this-week">This week</button></div>';
  html += '<section class="card stack">';
  html += '<label class="field"><span>Wins</span><textarea data-field="wins" maxlength="4000">' + esc(rev.wins || "") + '</textarea></label>';
  html += '<label class="field"><span>What slipped</span><textarea data-field="slipped" maxlength="4000">' + esc(rev.slipped || "") + '</textarea></label>';
  html += '<label class="field"><span>Next week’s focus</span><textarea data-field="next" maxlength="4000">' + esc(rev.next_focus || "") + '</textarea></label>';
  html += '</section>';
  html += '<section><h3>History</h3>';
  if (!keys.length) html += '<p class="muted">No reviews yet.</p>';
  else {
    html += '<div class="history" style="margin-top:8px">';
    keys.forEach(function (week) {
      var item = S.reviews[week];
      var preview = (item.wins || item.slipped || item.next_focus || "Empty review").split("\\n")[0];
      html += '<button type="button" class="btn" data-act="pick-week" data-date="' + esc(week) + '"><strong>' + esc(longDate(week)) + '</strong><br><span class="muted">' + esc(preview) + '</span></button>';
    });
    html += '</div>';
  }
  html += '</section></div>';
  return html;
}

function viewSettings() {
  var verse = S.config.verse || { reference: "", text: "" };
  var html = '<div class="stack"><div><p class="kicker">Edit</p><h2>Settings</h2><p class="note">Names, order, and the daily non-negotiables. Past days keep the percentage saved when they were written.</p></div>';
  html += '<section class="card stack">';
  html += '<label class="field"><span>Mission</span><textarea data-field="mission" maxlength="2000">' + esc(S.config.mission || "") + '</textarea></label>';
  html += '<label class="field"><span>Verse reference</span><input type="text" data-field="verse-ref" maxlength="80" value="' + esc(verse.reference || "") + '"></label>';
  html += '<label class="field"><span>Verse text</span><textarea data-field="verse-text" maxlength="500">' + esc(verse.text || "") + '</textarea></label>';
  html += '</section>';
  html += '<section><div class="subhead"><h3>Pillars and habits</h3><button type="button" class="btn" data-act="add-pillar">Add pillar</button></div>';
  (S.config.pillars || []).forEach(function (p, pi) {
    html += '<div class="card" style="margin-top:10px"><div class="subhead"><input type="text" data-field="pillar-name" data-id="' + esc(p.id) + '" maxlength="80" value="' + esc(p.name) + '" aria-label="Pillar name">';
    html += '<div class="row">';
    html += '<button type="button" class="icon-btn" data-act="move-pillar" data-id="' + esc(p.id) + '" data-dir="-1" aria-label="Move pillar up"' + (pi === 0 ? " disabled" : "") + '>↑</button>';
    html += '<button type="button" class="icon-btn" data-act="move-pillar" data-id="' + esc(p.id) + '" data-dir="1" aria-label="Move pillar down">↓</button>';
    html += '<button type="button" class="btn danger" data-act="remove-pillar" data-id="' + esc(p.id) + '">Remove</button></div></div>';
    (p.habits || []).forEach(function (h, hi) {
      html += '<div class="action" style="margin-top:8px"><input type="text" data-field="habit-name" data-pillar="' + esc(p.id) + '" data-id="' + esc(h.id) + '" maxlength="120" value="' + esc(h.name) + '" aria-label="Habit name">';
      html += '<button type="button" class="icon-btn" data-act="move-habit" data-pillar="' + esc(p.id) + '" data-id="' + esc(h.id) + '" data-dir="-1" aria-label="Move habit up"' + (hi === 0 ? " disabled" : "") + '>↑</button>';
      html += '<button type="button" class="icon-btn" data-act="move-habit" data-pillar="' + esc(p.id) + '" data-id="' + esc(h.id) + '" data-dir="1" aria-label="Move habit down">↓</button>';
      html += '<button type="button" class="btn danger" data-act="remove-habit" data-pillar="' + esc(p.id) + '" data-id="' + esc(h.id) + '">Remove</button></div>';
    });
    html += '<button type="button" class="btn" style="margin-top:10px" data-act="add-habit" data-pillar="' + esc(p.id) + '">Add habit</button></div>';
  });
  html += '</section>';
  html += '<section><div class="subhead"><h3>Rhythm timeline</h3><button type="button" class="btn" data-act="add-mark">Add mark</button></div>';
  html += '<p class="note">Clock times are Eastern. Sunrise and sunset follow the location on Rhythm.</p>';
  (S.config.timeline || []).forEach(function (item, i) {
    var solar = item.solar || "";
    html += '<div class="card action" style="margin-top:8px">';
    html += '<input type="text" data-field="mark-label" data-id="' + esc(item.id) + '" maxlength="80" value="' + esc(item.label) + '" aria-label="Mark label">';
    html += '<select data-field="mark-solar" data-id="' + esc(item.id) + '" aria-label="Mark kind">';
    html += '<option value=""' + (solar === "" ? " selected" : "") + '>Clock time</option>';
    html += '<option value="sunrise"' + (solar === "sunrise" ? " selected" : "") + '>Sunrise</option>';
    html += '<option value="sunset"' + (solar === "sunset" ? " selected" : "") + '>Sunset</option></select>';
    html += '<input type="time" data-field="mark-time" data-id="' + esc(item.id) + '" value="' + esc(item.time || "") + '" aria-label="Time"' + (solar ? " disabled" : "") + '>';
    html += '<button type="button" class="icon-btn" data-act="move-mark" data-id="' + esc(item.id) + '" data-dir="-1" aria-label="Move mark up"' + (i === 0 ? " disabled" : "") + '>↑</button>';
    html += '<button type="button" class="icon-btn" data-act="move-mark" data-id="' + esc(item.id) + '" data-dir="1" aria-label="Move mark down">↓</button>';
    html += '<button type="button" class="btn danger" data-act="remove-mark" data-id="' + esc(item.id) + '">Remove</button></div>';
  });
  html += '</section></div>';
  return html;
}

function goDate(date) {
  if (!parseDate(date)) return;
  flushAll();
  S.date = date;
  enqueueDay(function () { return ensureDate(date); }).then(function () { render(); }).catch(function (err) {
    setStatus("error", err.message || "Could not load that day");
    render();
  });
}
function setView(name) {
  flushAll();
  S.sheetOpen = false;
  S.sheetError = "";
  S.view = name;
  if (name === "month") {
    var dates = monthDates(S.month);
    ensureRange(dates[0], dates[dates.length - 1]).then(render).catch(function (err) {
      setStatus("error", err.message || "Could not load the month");
      render();
    });
    return;
  }
  render();
}
function requireName(value, label) {
  if (!String(value || "").trim()) {
    setStatus("error", label + " is required");
    return false;
  }
  return true;
}

function onClick(e) {
  var t = e.target.closest("[data-act]");
  if (!t || !e.currentTarget.contains(t)) return;
  var act = t.getAttribute("data-act");
  var id = t.getAttribute("data-id");
  var dir = +(t.getAttribute("data-dir") || 0);
  if (act === "shift-day") { goDate(addDays(S.date, dir)); return; }
  if (act === "jump-today") { goDate(S.today); return; }
  if (act === "habit") {
    var day = materialize(S.date);
    var prev = day.checks[id] === true;
    day.checks[id] = !prev;
    var sc = scoreDay(day.checks, allHabitIds());
    day.completion_pct = sc.pct;
    day.habit_done = sc.done;
    day.habit_total = sc.total;
    day.empty = false;
    render();
    saveDaySoon(S.date, true, function () {
      var d = S.days[S.date];
      if (!d) return;
      d.checks[id] = prev;
      var back = scoreDay(d.checks, allHabitIds());
      d.completion_pct = back.pct;
      d.habit_done = back.done;
      d.habit_total = back.total;
      render();
    });
    return;
  }
  if (act === "top-done") {
    var i = +t.getAttribute("data-i");
    var topDay = materialize(S.date);
    topDay.top3_done[i] = !topDay.top3_done[i];
    render();
    saveDaySoon(S.date, true);
    return;
  }
  if (act === "cell") {
    var date = t.getAttribute("data-date");
    if (date > S.today) return;
    var cellDay = materialize(date);
    var was = cellDay.checks[id] === true;
    cellDay.checks[id] = !was;
    var scored = scoreDay(cellDay.checks, allHabitIds());
    cellDay.completion_pct = scored.pct;
    cellDay.habit_done = scored.done;
    cellDay.habit_total = scored.total;
    cellDay.empty = false;
    S.history[date] = scored.pct;
    render();
    saveDaySoon(date, true, function () {
      var d = S.days[date];
      if (!d) return;
      d.checks[id] = was;
      var back = scoreDay(d.checks, allHabitIds());
      d.completion_pct = back.pct;
      d.habit_done = back.done;
      d.habit_total = back.total;
      if (back.total === 0 && !Object.keys(d.checks).length) delete S.history[date];
      else S.history[date] = back.pct;
      render();
    });
    return;
  }
  if (act === "shift-month") {
    var parts = S.month.split("-");
    var dt = new Date(Date.UTC(+parts[0], +parts[1] - 1 + dir, 1));
    S.month = dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1);
    var md = monthDates(S.month);
    ensureRange(md[0], md[md.length - 1]).then(render).catch(function (err) {
      setStatus("error", err.message || "Could not load the month");
      render();
    });
    return;
  }
  if (act === "preset") {
    var preset = PRESETS[+t.getAttribute("data-i")];
    if (!preset) return;
    S.config.location = { name: preset.name, lat: preset.lat, lon: preset.lon };
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "shift-year") {
    var nextYear = S.year + dir;
    if (nextYear < 2000 || nextYear > 2100) return;
    S.year = nextYear;
    render();
    return;
  }
  if (act === "heat") {
    S.heatDate = t.getAttribute("data-date");
    render();
    return;
  }
  if (act === "add-objective") {
    S.config.objectives.push({ id: nid("o"), pillar_id: t.getAttribute("data-pillar"), text: "New objective", done: false });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "toggle-objective") {
    var obj = findById(S.config.objectives, id);
    if (!obj) return;
    obj.done = !obj.done;
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-objective") {
    if (!confirm("Remove this objective?")) return;
    S.config.objectives = S.config.objectives.filter(function (o) { return o.id !== id; });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "add-area") {
    S.config.projects.push({ id: nid("a"), name: "New area", projects: [] });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-area") {
    if (!confirm("Remove this area and its projects?")) return;
    S.config.projects = S.config.projects.filter(function (a) { return a.id !== id; });
    if (S.openArea === id) { S.openArea = ""; S.openProject = ""; S.sheetOpen = false; }
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "move-area") {
    if (moveItem(S.config.projects, id, dir)) { saveConfigSoon(true); render(); }
    return;
  }
  if (act === "add-project") {
    var area = findById(S.config.projects, t.getAttribute("data-area"));
    if (!area) return;
    area.projects.push({ id: nid("j"), name: "New project", actions: [] });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-project") {
    if (!confirm("Remove this project?")) return;
    var areaR = findById(S.config.projects, t.getAttribute("data-area"));
    if (!areaR) return;
    areaR.projects = areaR.projects.filter(function (p) { return p.id !== id; });
    if (S.openArea === areaR.id && S.openProject === id) {
      S.openArea = "";
      S.openProject = "";
      S.sheetOpen = false;
    }
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "move-project") {
    var areaM = findById(S.config.projects, t.getAttribute("data-area"));
    if (areaM && moveItem(areaM.projects, id, dir)) { saveConfigSoon(true); render(); }
    return;
  }
  if (act === "add-action") {
    var areaA = findById(S.config.projects, t.getAttribute("data-area"));
    var proj = areaA && findById(areaA.projects, t.getAttribute("data-project"));
    if (!proj) return;
    proj.actions.push({ id: nid("n"), text: "Next action", done: false });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-action") {
    if (!confirm("Remove this next action?")) return;
    var areaD = findById(S.config.projects, t.getAttribute("data-area"));
    var projD = areaD && findById(areaD.projects, t.getAttribute("data-project"));
    if (!projD) return;
    projD.actions = projD.actions.filter(function (a) { return a.id !== id; });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "toggle-action") {
    var areaT = findById(S.config.projects, t.getAttribute("data-area"));
    var projT = areaT && findById(areaT.projects, t.getAttribute("data-project"));
    var actn = projT && findById(projT.actions, id);
    if (!actn) return;
    actn.done = !actn.done;
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "open-project") {
    S.openArea = t.getAttribute("data-area");
    S.openProject = id;
    S.stepFilter = "";
    S.kindFilter = "all";
    S.ideaFilter = "all";
    S.sheetOpen = false;
    S.openRows = {};
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (act === "close-project") {
    S.openArea = "";
    S.openProject = "";
    S.stepFilter = "";
    S.sheetOpen = false;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (act === "pick-step") {
    S.stepFilter = S.stepFilter === id ? "" : id;
    render();
    return;
  }
  if (act === "clear-step") {
    S.stepFilter = "";
    render();
    return;
  }
  if (act === "kind-filter") {
    S.kindFilter = t.getAttribute("data-kind") || "all";
    render();
    return;
  }
  if (act === "idea-filter") {
    S.ideaFilter = t.getAttribute("data-kind") || "all";
    render();
    return;
  }
  if (act === "idea-type") {
    S.ideaType = t.getAttribute("data-type") || "idea";
    var typeButtons = t.parentNode ? t.parentNode.querySelectorAll("button") : [];
    for (var ti = 0; ti < typeButtons.length; ti++) {
      typeButtons[ti].setAttribute("aria-pressed", typeButtons[ti] === t ? "true" : "false");
    }
    return;
  }
  if (act === "open-idea") {
    S.ideaContext = t.getAttribute("data-ctx") || "General";
    S.sheetError = "";
    S.sheetOpen = true;
    S.focusSheet = true;
    render();
    return;
  }
  if (act === "close-sheet") {
    S.sheetOpen = false;
    S.sheetError = "";
    render();
    return;
  }
  if (act === "save-idea") {
    saveIdea();
    return;
  }
  if (act === "add-step") {
    addStep();
    return;
  }
  if (act === "remove-step") {
    if (!confirm("Remove this roadmap step?")) return;
    removeStep(id);
    return;
  }
  if (act === "move-step") {
    moveStep(id, dir);
    return;
  }
  if (act === "cycle-step") {
    cycleStep(id);
    return;
  }
  if (act === "add-item") {
    addItem();
    return;
  }
  if (act === "toggle-item") {
    var itemT = activeProject();
    var oneT = itemT && findById(itemT.items, id);
    if (!oneT) return;
    oneT.done = !oneT.done;
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-item") {
    if (!confirm("Remove this item?")) return;
    var itemR = activeProject();
    if (!itemR) return;
    itemR.items = (itemR.items || []).filter(function (item) { return item.id !== id; });
    delete S.openRows[id];
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "add-change") {
    addChange();
    return;
  }
  if (act === "remove-change") {
    if (!confirm("Remove this change?")) return;
    var changeP = activeProject();
    if (!changeP) return;
    changeP.changes = (changeP.changes || []).filter(function (c) { return c.id !== id; });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "archive-idea" || act === "restore-idea") {
    var ideaP = activeProject();
    var idea = ideaP && findById(ideaP.ideas, id);
    if (!idea) return;
    if (act === "archive-idea") idea.archived = true;
    else delete idea.archived;
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-idea") {
    if (!confirm("Delete this idea?")) return;
    var ideaR = activeProject();
    if (!ideaR) return;
    ideaR.ideas = (ideaR.ideas || []).filter(function (ideaRow) { return ideaRow.id !== id; });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "add-pillar") {
    S.config.pillars.push({ id: nid("p"), name: "New pillar", habits: [] });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-pillar") {
    if (!confirm("Remove this pillar and its habits? Days already recorded keep their history.")) return;
    var gone = findById(S.config.pillars, id);
    S.config.pillars = S.config.pillars.filter(function (p) { return p.id !== id; });
    if (gone) {
      var hid = {};
      (gone.habits || []).forEach(function (h) { hid[h.id] = true; });
      S.config.objectives = (S.config.objectives || []).filter(function (o) { return o.pillar_id !== id; });
    }
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "move-pillar") {
    if (moveItem(S.config.pillars, id, dir)) { saveConfigSoon(true); render(); }
    return;
  }
  if (act === "add-habit") {
    var pillar = findById(S.config.pillars, t.getAttribute("data-pillar"));
    if (!pillar) return;
    pillar.habits.push({ id: nid("h"), name: "New habit" });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-habit") {
    if (!confirm("Remove this habit? Days already recorded keep their history.")) return;
    var ph = findById(S.config.pillars, t.getAttribute("data-pillar"));
    if (!ph) return;
    ph.habits = ph.habits.filter(function (h) { return h.id !== id; });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "move-habit") {
    var pm = findById(S.config.pillars, t.getAttribute("data-pillar"));
    if (pm && moveItem(pm.habits, id, dir)) { saveConfigSoon(true); render(); }
    return;
  }
  if (act === "add-mark") {
    var hasRise = (S.config.timeline || []).some(function (m) { return m.solar === "sunrise"; });
    var hasSet = (S.config.timeline || []).some(function (m) { return m.solar === "sunset"; });
    S.config.timeline.push({ id: nid("m"), label: "New mark", time: "12:00", solar: null });
    if (hasRise && hasSet) { /* clock mark */ }
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "remove-mark") {
    if (!confirm("Remove this mark?")) return;
    S.config.timeline = S.config.timeline.filter(function (m) { return m.id !== id; });
    saveConfigSoon(true);
    render();
    return;
  }
  if (act === "move-mark") {
    if (moveItem(S.config.timeline, id, dir)) { saveConfigSoon(true); render(); }
    return;
  }
  if (act === "shift-week") {
    flushAll();
    S.week = addDays(S.week, dir * 7);
    render();
    return;
  }
  if (act === "this-week") {
    flushAll();
    S.week = sundayOnOrBefore(S.today);
    render();
    return;
  }
  if (act === "pick-week") {
    flushAll();
    S.week = t.getAttribute("data-date");
    render();
  }
}

function onInput(e) {
  var t = e.target;
  var field = t.getAttribute && t.getAttribute("data-field");
  if (!field) return;
  var id = t.getAttribute("data-id");
  if (field === "top") {
    materialize(S.date).top3[+t.getAttribute("data-i")] = t.value;
    saveDaySoon(S.date, false);
    return;
  }
  if (field === "saw" || field === "fell" || field === "note") {
    var day = materialize(S.date);
    if (field === "saw") day.reflection.saw_god = t.value;
    else if (field === "fell") day.reflection.fell_short = t.value;
    else day.note = t.value;
    saveDaySoon(S.date, false);
    return;
  }
  if (field === "wins" || field === "slipped" || field === "next") {
    var rev = materializeReview(S.week);
    if (field === "wins") rev.wins = t.value;
    else if (field === "slipped") rev.slipped = t.value;
    else rev.next_focus = t.value;
    saveReviewSoon(false);
    return;
  }
  if (field === "mission") {
    if (!requireName(t.value, "Mission")) return;
    S.config.mission = t.value;
    saveConfigSoon(false);
    return;
  }
  if (field === "verse-ref") {
    if (!requireName(t.value, "Verse reference")) return;
    S.config.verse.reference = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "verse-text") {
    S.config.verse.text = t.value;
    saveConfigSoon(false);
    return;
  }
  if (field === "loc-name") {
    if (!requireName(t.value, "Location name")) return;
    S.config.location.name = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "loc-lat" || field === "loc-lon") {
    var n = Number(t.value);
    var lat = field === "loc-lat";
    if (!Number.isFinite(n) || (lat && (n < -90 || n > 90)) || (!lat && (n < -180 || n > 180))) {
      setStatus("error", lat ? "Latitude must be a number from -90 to 90" : "Longitude must be a number from -180 to 180");
      return;
    }
    S.config.location[lat ? "lat" : "lon"] = n;
    saveConfigSoon(false);
    return;
  }
  if (field === "pillar-name") {
    if (!requireName(t.value, "Pillar name")) return;
    var pillar = findById(S.config.pillars, id);
    if (pillar) pillar.name = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "habit-name") {
    if (!requireName(t.value, "Habit name")) return;
    var hp = findById(S.config.pillars, t.getAttribute("data-pillar"));
    var habit = hp && findById(hp.habits, id);
    if (habit) habit.name = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "area-name") {
    if (!requireName(t.value, "Area name")) return;
    var area = findById(S.config.projects, id);
    if (area) area.name = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "project-name") {
    if (!requireName(t.value, "Project name")) return;
    var areaP = findById(S.config.projects, t.getAttribute("data-area"));
    var proj = areaP && findById(areaP.projects, id);
    if (proj) proj.name = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "action-text") {
    if (!requireName(t.value, "Next action")) return;
    var areaX = findById(S.config.projects, t.getAttribute("data-area"));
    var projX = areaX && findById(areaX.projects, t.getAttribute("data-project"));
    var action = projX && findById(projX.actions, id);
    if (action) action.text = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "action-hint" || field === "action-owner") {
    var areaH = findById(S.config.projects, t.getAttribute("data-area"));
    var projH = areaH && findById(areaH.projects, t.getAttribute("data-project"));
    var actionH = projH && findById(projH.actions, id);
    if (!actionH) return;
    var extra = t.value.trim();
    var key = field === "action-hint" ? "hint" : "owner";
    if (extra) actionH[key] = extra;
    else delete actionH[key];
    if (field === "action-owner") paintOwner(t, extra);
    saveConfigSoon(false);
    return;
  }
  if (field === "phase" || field === "subtitle" || field === "target" || field === "session-note") {
    var brief = activeProject();
    if (!brief) return;
    var briefValue = t.value.trim();
    var briefKey = field === "session-note" ? "session_note" : field;
    if (briefValue) brief[briefKey] = briefValue;
    else delete brief[briefKey];
    saveConfigSoon(false);
    return;
  }
  if (field === "step-title") {
    if (!requireName(t.value, "Roadmap step")) return;
    var stepP = activeProject();
    var step = stepP && findById(stepP.steps, id);
    if (step) step.title = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "step-detail") {
    var stepD = activeProject();
    var stepRow = stepD && findById(stepD.steps, id);
    if (!stepRow) return;
    var stepDetail = t.value.trim();
    if (stepDetail) stepRow.detail = stepDetail;
    else delete stepRow.detail;
    saveConfigSoon(false);
    return;
  }
  if (field === "item-title") {
    if (!requireName(t.value, "Item title")) return;
    var itemP = activeProject();
    var item = itemP && findById(itemP.items, id);
    if (item) item.title = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "item-detail") {
    var itemD = activeProject();
    var itemRow = itemD && findById(itemD.items, id);
    if (!itemRow) return;
    var itemDetail = t.value.trim();
    if (itemDetail) itemRow.detail = itemDetail;
    else delete itemRow.detail;
    saveConfigSoon(false);
    return;
  }
  if (field === "item-owner") {
    var itemO = activeProject();
    var owned = itemO && findById(itemO.items, id);
    if (!owned) return;
    var ownerName = t.value.trim();
    if (ownerName) owned.owner = ownerName;
    else delete owned.owner;
    paintOwner(t, ownerName);
    saveConfigSoon(false);
    return;
  }
  if (field === "idea-text") {
    S.ideaText = t.value;
    if (S.sheetError) {
      S.sheetError = "";
      var sheetErr = $("sheet-err");
      if (sheetErr) sheetErr.remove();
    }
    return;
  }
  if (field === "objective-text") {
    if (!requireName(t.value, "Objective")) return;
    var objective = findById(S.config.objectives, id);
    if (objective) objective.text = t.value.trim();
    saveConfigSoon(false);
    return;
  }
  if (field === "mark-label") {
    if (!requireName(t.value, "Timeline label")) return;
    var mark = findById(S.config.timeline, id);
    if (mark) mark.label = t.value.trim();
    saveConfigSoon(false);
  }
}

function onChange(e) {
  var t = e.target;
  var field = t.getAttribute && t.getAttribute("data-field");
  if (field === "jump-date") {
    if (parseDate(t.value)) goDate(t.value);
    return;
  }
  if (field === "mark-time") {
    var mark = findById(S.config.timeline, t.getAttribute("data-id"));
    if (!mark || mark.solar) return;
    if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(t.value)) {
      setStatus("error", "Time must be HH:MM");
      return;
    }
    mark.time = t.value;
    saveConfigSoon(true);
    return;
  }
  if (field === "step-status") {
    var statusP = activeProject();
    var statusStep = statusP && findById(statusP.steps, t.getAttribute("data-id"));
    if (!statusStep) return;
    if (ROADMAP.stepStatus.indexOf(t.value) < 0) return;
    statusStep.status = t.value;
    saveConfigSoon(true);
    render();
    return;
  }
  if (field === "item-kind" || field === "item-group" || field === "item-step") {
    var kindP = activeProject();
    var kindItem = kindP && findById(kindP.items, t.getAttribute("data-id"));
    if (!kindItem) return;
    if (field === "item-kind") {
      if (ROADMAP.kinds.indexOf(t.value) < 0) return;
      kindItem.kind = t.value;
    } else if (field === "item-group") {
      if (ROADMAP.groups.indexOf(t.value) < 0) return;
      kindItem.group = t.value;
    } else if (t.value) kindItem.step_id = t.value;
    else delete kindItem.step_id;
    saveConfigSoon(true);
    render();
    return;
  }
  if (field === "idea-context") {
    S.ideaContext = t.value;
    return;
  }
  if (field === "mark-solar") {
    var item = findById(S.config.timeline, t.getAttribute("data-id"));
    if (!item) return;
    if (t.value === "sunrise" || t.value === "sunset") {
      var clash = (S.config.timeline || []).some(function (m) { return m.id !== item.id && m.solar === t.value; });
      if (clash) {
        setStatus("error", "Only one sunrise and one sunset mark");
        render();
        return;
      }
      item.solar = t.value;
      item.time = null;
    } else {
      item.solar = null;
      item.time = item.time || "12:00";
    }
    saveConfigSoon(true);
    render();
  }
}

function bindChrome() {
  $("nav").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-nav]");
    if (!btn) return;
    setView(btn.getAttribute("data-nav"));
  });
  $("theme-btn").addEventListener("click", cycleTheme);
  $("main").addEventListener("click", onClick);
  $("main").addEventListener("input", onInput);
  $("main").addEventListener("change", onChange);
  $("main").addEventListener("toggle", onToggle, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && S.sheetOpen) {
      S.sheetOpen = false;
      S.sheetError = "";
      render();
    }
  });
  window.addEventListener("pagehide", flushKeepalive);
  applyTheme(themeName());
}

function boot() {
  bindChrome();
  api("api/state").then(function (data) {
    ingest(data, true);
    S.date = data.today;
    S.month = data.today.slice(0, 7);
    S.year = +data.today.slice(0, 4);
    S.week = sundayOnOrBefore(data.today);
    render();
  }).catch(function (err) {
    $("main").innerHTML = '<p class="banner">' + esc(err.message || "Could not load") + "</p>";
  });
}
`;
