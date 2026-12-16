// Browser-safe helpers. Embedded in the page and evaluated on the server.
// Keep this free of backticks and ${ so it can live inside a template literal.
export const PURE_SOURCE = `
"use strict";

function addDays(iso, n) {
  var p = iso.split("-");
  var dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
  return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1) + "-" + pad2(dt.getUTCDate());
}

function pad2(n) {
  return (n < 10 ? "0" : "") + n;
}

function parseDate(s) {
  if (typeof s !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return null;
  var p = s.split("-");
  var y = +p[0], m = +p[1], d = +p[2];
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  var dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return s;
}

function etDate(ms) {
  var fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  var parts = fmt.formatToParts(new Date(ms == null ? Date.now() : ms));
  var p = {};
  for (var i = 0; i < parts.length; i++) p[parts[i].type] = parts[i].value;
  return p.year + "-" + p.month + "-" + p.day;
}

function daysBetween(a, b) {
  var pa = a.split("-"), pb = b.split("-");
  var ua = Date.UTC(+pa[0], +pa[1] - 1, +pa[2]);
  var ub = Date.UTC(+pb[0], +pb[1] - 1, +pb[2]);
  return Math.round((ub - ua) / 86400000);
}

function weekday(iso) {
  var p = iso.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay();
}

function isSunday(iso) {
  return weekday(iso) === 0;
}

function sundayOnOrBefore(iso) {
  return addDays(iso, -weekday(iso));
}

function scoreDay(checks, ids) {
  var list = Array.isArray(ids) ? ids : [];
  var done = 0;
  for (var i = 0; i < list.length; i++) {
    if (checks && checks[list[i]] === true) done++;
  }
  var total = list.length;
  var pct = total === 0 ? 0 : Math.round((done * 100) / total);
  return { pct: pct, done: done, total: total, ids: list.slice() };
}

function streakStats(pctByDate, today) {
  var map = pctByDate || {};
  var keys = Object.keys(map);
  var good = [];
  for (var i = 0; i < keys.length; i++) {
    if (keys[i] <= today && map[keys[i]] >= 80) good.push(keys[i]);
  }
  good.sort();
  var faithful = good.length;
  var longest = 0;
  var run = 0;
  var prev = null;
  for (var g = 0; g < good.length; g++) {
    if (prev && daysBetween(prev, good[g]) === 1) run++;
    else run = 1;
    if (run > longest) longest = run;
    prev = good[g];
  }
  function runEnding(endDate) {
    var n = 0;
    var cursor = endDate;
    var guard = 0;
    while (guard < 4000 && map[cursor] >= 80) {
      n++;
      cursor = addDays(cursor, -1);
      guard++;
    }
    return n;
  }
  var yest = addDays(today, -1);
  var current = 0;
  if (map[today] >= 80) current = runEnding(today);
  else if (map[yest] >= 80) current = runEnding(yest);
  if (current > longest) longest = current;
  return { current: current, longest: longest, faithful: faithful };
}

function tzOffsetHours(dateISO) {
  var utc = new Date(dateISO + "T12:00:00Z");
  var fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  var parts = fmt.formatToParts(utc);
  var p = {};
  for (var i = 0; i < parts.length; i++) p[parts[i].type] = parts[i].value;
  var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
  return (asUTC - utc.getTime()) / 3600000;
}

function formatClock(minutes) {
  var m = Math.round(minutes);
  m = ((m % 1440) + 1440) % 1440;
  var h = Math.floor(m / 60);
  var min = m % 60;
  var ampm = h >= 12 ? "PM" : "AM";
  var h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return h12 + ":" + pad2(min) + " " + ampm;
}

function degToRad(d) { return d * Math.PI / 180; }
function radToDeg(r) { return r * 180 / Math.PI; }

function noaaJD(year, month, day) {
  var y = year, m = month;
  if (m <= 2) { y -= 1; m += 12; }
  var A = Math.floor(y / 100);
  var B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function noaaJulianCent(jd) { return (jd - 2451545.0) / 36525.0; }

function noaaGeomMeanLongSun(t) {
  var L0 = 280.46646 + t * (36000.76983 + t * 0.0003032);
  while (L0 > 360) L0 -= 360;
  while (L0 < 0) L0 += 360;
  return L0;
}

function noaaGeomMeanAnomalySun(t) {
  return 357.52911 + t * (35999.05029 - 0.0001537 * t);
}

function noaaEccentricity(t) {
  return 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
}

function noaaSunEqOfCenter(t) {
  var m = noaaGeomMeanAnomalySun(t);
  var mrad = degToRad(m);
  var sinm = Math.sin(mrad);
  var sin2m = Math.sin(mrad + mrad);
  var sin3m = Math.sin(mrad + mrad + mrad);
  return sinm * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin2m * (0.019993 - 0.000101 * t) + sin3m * 0.000289;
}

function noaaSunTrueLong(t) { return noaaGeomMeanLongSun(t) + noaaSunEqOfCenter(t); }

function noaaSunApparentLong(t) {
  var omega = 125.04 - 1934.136 * t;
  return noaaSunTrueLong(t) - 0.00569 - 0.00478 * Math.sin(degToRad(omega));
}

function noaaMeanObliquity(t) {
  var seconds = 21.448 - t * (46.8150 + t * (0.00059 - t * 0.001813));
  return 23 + (26 + seconds / 60) / 60;
}

function noaaObliquityCorrection(t) {
  var omega = 125.04 - 1934.136 * t;
  return noaaMeanObliquity(t) + 0.00256 * Math.cos(degToRad(omega));
}

function noaaDeclination(t) {
  var e = noaaObliquityCorrection(t);
  var lambda = noaaSunApparentLong(t);
  var sint = Math.sin(degToRad(e)) * Math.sin(degToRad(lambda));
  return radToDeg(Math.asin(sint));
}

function noaaEquationOfTime(t) {
  var epsilon = noaaObliquityCorrection(t);
  var l0 = noaaGeomMeanLongSun(t);
  var e = noaaEccentricity(t);
  var m = noaaGeomMeanAnomalySun(t);
  var y = Math.tan(degToRad(epsilon) / 2);
  y *= y;
  var sin2l0 = Math.sin(2 * degToRad(l0));
  var sinm = Math.sin(degToRad(m));
  var cos2l0 = Math.cos(2 * degToRad(l0));
  var sin4l0 = Math.sin(4 * degToRad(l0));
  var sin2m = Math.sin(2 * degToRad(m));
  var Etime = y * sin2l0 - 2 * e * sinm + 4 * e * y * sinm * cos2l0 - 0.5 * y * y * sin4l0 - 1.25 * e * e * sin2m;
  return radToDeg(Etime) * 4;
}

function noaaHourAngle(lat, solarDec) {
  var latRad = degToRad(lat);
  var sdRad = degToRad(solarDec);
  var cosLat = Math.cos(latRad);
  var cosSd = Math.cos(sdRad);
  if (Math.abs(cosLat) < 1e-8 || Math.abs(cosSd) < 1e-8) return null;
  var arg = Math.cos(degToRad(90.833)) / (cosLat * cosSd) - Math.tan(latRad) * Math.tan(sdRad);
  if (arg < -1 || arg > 1 || arg !== arg) return null;
  return Math.acos(arg);
}

function noaaRiseSetUTC(rise, jd, lat, lon) {
  var t = noaaJulianCent(jd);
  var eqTime = noaaEquationOfTime(t);
  var solarDec = noaaDeclination(t);
  var hourAngle = noaaHourAngle(lat, solarDec);
  if (hourAngle == null) return null;
  if (!rise) hourAngle = -hourAngle;
  var delta = lon + radToDeg(hourAngle);
  var timeUTC = 720 - 4 * delta - eqTime;
  if (timeUTC !== timeUTC) return null;
  return timeUTC;
}

function noaaRiseSet(rise, jd, lat, lon) {
  var first = noaaRiseSetUTC(rise, jd, lat, lon);
  if (first == null) return null;
  var second = noaaRiseSetUTC(rise, jd + first / 1440, lat, lon);
  return second == null ? null : second;
}

function sunTimes(dateISO, lat, lon) {
  if (!parseDate(dateISO)) return null;
  if (typeof lat !== "number" || typeof lon !== "number") return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  var p = dateISO.split("-");
  var jd = noaaJD(+p[0], +p[1], +p[2]);
  var riseUTC = noaaRiseSet(true, jd, lat, lon);
  var setUTC = noaaRiseSet(false, jd, lat, lon);
  if (riseUTC == null || setUTC == null) return null;
  var off = tzOffsetHours(dateISO);
  var riseMin = riseUTC + off * 60;
  var setMin = setUTC + off * 60;
  return {
    sunriseMin: riseMin,
    sunsetMin: setMin,
    sunrise: formatClock(riseMin),
    sunset: formatClock(setMin)
  };
}

var ROADMAP = {
  stepStatus: ["todo", "in_progress", "done"],
  stepStatusLabel: { todo: "Not started", in_progress: "In progress", done: "Done" },
  kinds: ["task", "decision", "fix", "question"],
  kindLabel: { task: "Task", decision: "Decision", fix: "Fix", question: "Question" },
  groups: ["before_beta", "before_launch", "after_launch", "general"],
  groupLabel: {
    before_beta: "Before beta",
    before_launch: "Before launch",
    after_launch: "After launch",
    general: "General"
  },
  ideaTypes: ["idea", "feature", "tweak", "bug"],
  ideaTypeLabel: { idea: "Idea", feature: "Feature", tweak: "Tweak", bug: "Bug" },
  ideaContexts: ["General", "Current session", "Roadmap", "Open items", "Watch-outs"]
};

function nextStepStatus(status) {
  var list = ROADMAP.stepStatus;
  var i = list.indexOf(status);
  if (i < 0) return list[0];
  return list[(i + 1) % list.length];
}

function projectBriefStats(project) {
  var steps = (project && project.steps) || [];
  var items = (project && project.items) || [];
  var actions = (project && project.actions) || [];
  var doneSteps = 0;
  var current = null;
  var fallback = null;
  var here = [];
  var i;
  for (i = 0; i < steps.length; i++) {
    var step = steps[i];
    if (step.status === "done") {
      doneSteps++;
      continue;
    }
    if (step.status === "in_progress") {
      here.push(step.id);
      if (!current || step.num < current.num) current = step;
    }
    if (!fallback || step.num < fallback.num) fallback = step;
  }
  if (!here.length && fallback) here.push(fallback.id);
  if (!current) current = fallback;
  var open = 0;
  var before = 0;
  var after = 0;
  var general = 0;
  var sessionDone = 0;
  for (i = 0; i < items.length; i++) {
    if (items[i].done === true) continue;
    open++;
    if (items[i].group === "after_launch") after++;
    else if (items[i].group === "before_beta" || items[i].group === "before_launch") before++;
    else general++;
  }
  for (i = 0; i < actions.length; i++) if (actions[i].done === true) sessionDone++;
  return {
    stepsDone: doneSteps,
    stepsTotal: steps.length,
    openItems: open,
    openBefore: before,
    openAfter: after,
    openGeneral: general,
    sessionDone: sessionDone,
    sessionTotal: actions.length,
    phase: (project && project.phase) || "",
    currentTitle: current ? current.title : "",
    currentId: current ? current.id : "",
    hereIds: here
  };
}

function selectProjectItems(project, opts) {
  var stepId = (opts && opts.stepId) || "";
  var kind = (opts && opts.kind) || "all";
  var wantDone = !!(opts && opts.done);
  var items = (project && project.items) || [];
  var out = [];
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    if ((item.done === true) !== wantDone) continue;
    if (kind !== "all" && item.kind !== kind) continue;
    if (stepId && item.step_id !== stepId) continue;
    out.push(item);
  }
  return out;
}

function groupOpenItems(items) {
  var buckets = {};
  var g;
  for (g = 0; g < ROADMAP.groups.length; g++) buckets[ROADMAP.groups[g]] = [];
  for (var i = 0; i < items.length; i++) {
    var id = buckets[items[i].group] ? items[i].group : "general";
    buckets[id].push(items[i]);
  }
  var groups = [];
  for (g = 0; g < ROADMAP.groups.length; g++) {
    var key = ROADMAP.groups[g];
    if (buckets[key].length) groups.push({ id: key, label: ROADMAP.groupLabel[key], items: buckets[key] });
  }
  return groups;
}
`;
