import { PURE_SOURCE } from "./pure.js";

const pure = new Function(
  `${PURE_SOURCE}\nreturn { addDays, parseDate, etDate, daysBetween, weekday, isSunday, sundayOnOrBefore, scoreDay, streakStats, sunTimes, formatClock, tzOffsetHours, ROADMAP, nextStepStatus, projectBriefStats, selectProjectItems, groupOpenItems };`
)();

export const addDays = pure.addDays;
export const parseDate = pure.parseDate;
export const etDate = pure.etDate;
export const daysBetween = pure.daysBetween;
export const weekday = pure.weekday;
export const isSunday = pure.isSunday;
export const sundayOnOrBefore = pure.sundayOnOrBefore;
export const scoreDay = pure.scoreDay;
export const streakStats = pure.streakStats;
export const sunTimes = pure.sunTimes;
export const formatClock = pure.formatClock;
export const tzOffsetHours = pure.tzOffsetHours;
export const ROADMAP = pure.ROADMAP;
export const nextStepStatus = pure.nextStepStatus;
export const projectBriefStats = pure.projectBriefStats;
export const selectProjectItems = pure.selectProjectItems;
export const groupOpenItems = pure.groupOpenItems;

export const LIMITS = {
  bodyBytes: 262144,
  mission: 2000,
  verseRef: 80,
  verseText: 500,
  name: 80,
  habitName: 120,
  label: 80,
  action: 200,
  objective: 300,
  top3Item: 200,
  note: 4000,
  reflection: 4000,
  review: 4000,
  pillars: 12,
  habitsPerPillar: 20,
  habitsTotal: 80,
  timeline: 24,
  areas: 12,
  projectsPerArea: 30,
  actionsPerProject: 40,
  objectives: 40,
  directoryGroups: 12,
  botsPerGroup: 30,
  directoryRole: 300,
  directoryStatus: 120,
  directoryLink: 300,
  directoryNote: 500,
  checks: 80,
  rangeDays: 366,
  historyRows: 5000,
  reviewRows: 200,
  hint: 160,
  owner: 24,
  phase: 80,
  subtitle: 140,
  target: 48,
  sessionNote: 160,
  stepTitle: 80,
  stepDetail: 400,
  stepsPerProject: 24,
  itemTitle: 160,
  itemDetail: 800,
  itemsPerProject: 50,
  changeText: 300,
  changesPerProject: 40,
  ideaText: 2000,
  ideasPerProject: 50,
};

const ID_RE = /^[a-z][a-z0-9-]{0,31}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function safeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const n = Math.max(a.length, b.length);
  let r = a.length ^ b.length;
  for (let i = 0; i < n; i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}

export function defaultRange(today) {
  const y = today.slice(0, 4);
  return { from: `${y}-01-01`, to: `${y}-12-31` };
}

export function validateRange(from, to) {
  const a = parseDate(from);
  const b = parseDate(to);
  if (!a || !b) return { ok: false, error: "from and to must be YYYY-MM-DD" };
  if (a > b) return { ok: false, error: "from must be on or before to" };
  if (daysBetween(a, b) > LIMITS.rangeDays) return { ok: false, error: "Date range is too long" };
  return { ok: true, from: a, to: b };
}

function badControls(s, multiline) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 10 || c === 9) {
      if (!multiline) return true;
      continue;
    }
    if (c < 32 || c === 127) return true;
  }
  return false;
}

export function cleanText(value, max, label, opt = {}) {
  const allowEmpty = !!opt.allowEmpty;
  const multiline = !!opt.multiline;
  if (typeof value !== "string") return { ok: false, error: `${label} must be text` };
  let t = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (badControls(t, multiline)) return { ok: false, error: `${label} has invalid characters` };
  if (!multiline) t = t.trim();
  if (!allowEmpty && !t.trim()) return { ok: false, error: `${label} is required` };
  if ([...t].length > max) return { ok: false, error: `${label} is too long` };
  return { ok: true, value: t };
}

function needId(id, label, seen) {
  if (typeof id !== "string" || !ID_RE.test(id)) return { ok: false, error: `${label} id is invalid` };
  if (seen.has(id)) return { ok: false, error: `Duplicate ${label} id` };
  seen.add(id);
  return { ok: true, id };
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

export function habitIdsOf(config) {
  const ids = [];
  for (const p of config.pillars || []) {
    for (const h of p.habits || []) ids.push(h.id);
  }
  return ids;
}

function validateVerse(verse) {
  if (!verse || typeof verse !== "object" || Array.isArray(verse)) return { ok: false, error: "verse must be an object" };
  const reference = cleanText(verse.reference, LIMITS.verseRef, "Verse reference");
  if (!reference.ok) return reference;
  const text = verse.text == null ? { ok: true, value: "" } : cleanText(verse.text, LIMITS.verseText, "Verse text", { allowEmpty: true });
  if (!text.ok) return text;
  return { ok: true, value: { reference: reference.value, text: text.value } };
}

function validateLocation(location) {
  if (!location || typeof location !== "object" || Array.isArray(location)) return { ok: false, error: "location must be an object" };
  const name = cleanText(location.name, LIMITS.name, "Location name");
  if (!name.ok) return name;
  if (typeof location.lat !== "number" || !Number.isFinite(location.lat) || location.lat < -90 || location.lat > 90) {
    return { ok: false, error: "latitude must be a number from -90 to 90" };
  }
  if (typeof location.lon !== "number" || !Number.isFinite(location.lon) || location.lon < -180 || location.lon > 180) {
    return { ok: false, error: "longitude must be a number from -180 to 180" };
  }
  return { ok: true, value: { name: name.value, lat: round4(location.lat), lon: round4(location.lon) } };
}

function validateTimeline(items) {
  if (!Array.isArray(items)) return { ok: false, error: "timeline must be a list" };
  if (items.length > LIMITS.timeline) return { ok: false, error: "Too many timeline marks" };
  const seen = new Set();
  let sunrise = 0;
  let sunset = 0;
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: "timeline mark is invalid" };
    const id = needId(item.id, "timeline", seen);
    if (!id.ok) return id;
    const label = cleanText(item.label, LIMITS.label, "Timeline label");
    if (!label.ok) return label;
    let solar = null;
    let time = null;
    if (item.solar != null && item.solar !== "") {
      if (item.solar !== "sunrise" && item.solar !== "sunset") return { ok: false, error: "solar must be sunrise or sunset" };
      solar = item.solar;
      if (solar === "sunrise") sunrise++;
      if (solar === "sunset") sunset++;
    } else {
      if (typeof item.time !== "string" || !TIME_RE.test(item.time)) return { ok: false, error: "timeline time must be HH:MM" };
      time = item.time;
    }
    out.push({ id: id.id, label: label.value, time, solar });
  }
  if (sunrise > 1 || sunset > 1) return { ok: false, error: "Only one sunrise and one sunset mark" };
  return { ok: true, value: out };
}

function validatePillars(pillars) {
  if (!Array.isArray(pillars)) return { ok: false, error: "pillars must be a list" };
  if (pillars.length > LIMITS.pillars) return { ok: false, error: "Too many pillars" };
  const pseen = new Set();
  const hseen = new Set();
  let habitCount = 0;
  const out = [];
  for (const p of pillars) {
    if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, error: "pillar is invalid" };
    const id = needId(p.id, "pillar", pseen);
    if (!id.ok) return id;
    const name = cleanText(p.name, LIMITS.name, "Pillar name");
    if (!name.ok) return name;
    if (!Array.isArray(p.habits)) return { ok: false, error: "pillar habits must be a list" };
    if (p.habits.length > LIMITS.habitsPerPillar) return { ok: false, error: "Too many habits in a pillar" };
    const habits = [];
    for (const h of p.habits) {
      if (!h || typeof h !== "object" || Array.isArray(h)) return { ok: false, error: "habit is invalid" };
      const hid = needId(h.id, "habit", hseen);
      if (!hid.ok) return hid;
      const hname = cleanText(h.name, LIMITS.habitName, "Habit name");
      if (!hname.ok) return hname;
      habits.push({ id: hid.id, name: hname.value });
      habitCount++;
    }
    out.push({ id: id.id, name: name.value, habits });
  }
  if (habitCount > LIMITS.habitsTotal) return { ok: false, error: "Too many habits" };
  return { ok: true, value: out };
}

function optText(value, max, label, multiline) {
  if (value == null) return { ok: true, value: "" };
  const text = cleanText(value, max, label, { allowEmpty: true, multiline: !!multiline });
  if (!text.ok) return text;
  return { ok: true, value: multiline ? text.value.trim() : text.value };
}

function putText(obj, key, value) {
  if (value) obj[key] = value;
}

const STAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function validStamp(value) {
  if (typeof value !== "string" || !STAMP_RE.test(value)) return false;
  if (!parseDate(value.slice(0, 10))) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms);
}

function validateActions(actions) {
  if (!Array.isArray(actions)) return { ok: false, error: "project actions must be a list" };
  if (actions.length > LIMITS.actionsPerProject) return { ok: false, error: "Too many next actions" };
  const seen = new Set();
  const out = [];
  for (const act of actions) {
    if (!act || typeof act !== "object" || Array.isArray(act)) return { ok: false, error: "next action is invalid" };
    const id = needId(act.id, "action", seen);
    if (!id.ok) return id;
    const text = cleanText(act.text, LIMITS.action, "Next action");
    if (!text.ok) return text;
    if (typeof act.done !== "boolean") return { ok: false, error: "next action done must be true or false" };
    const hint = optText(act.hint, LIMITS.hint, "Action hint");
    if (!hint.ok) return hint;
    const owner = optText(act.owner, LIMITS.owner, "Owner");
    if (!owner.ok) return owner;
    const row = { id: id.id, text: text.value, done: act.done };
    putText(row, "hint", hint.value);
    putText(row, "owner", owner.value);
    out.push(row);
  }
  return { ok: true, value: out };
}

function validateSteps(steps) {
  if (steps == null) return { ok: true, value: [] };
  if (!Array.isArray(steps)) return { ok: false, error: "roadmap steps must be a list" };
  if (steps.length > LIMITS.stepsPerProject) return { ok: false, error: "Too many roadmap steps" };
  const seen = new Set();
  const nums = new Set();
  const out = [];
  for (const step of steps) {
    if (!step || typeof step !== "object" || Array.isArray(step)) return { ok: false, error: "roadmap step is invalid" };
    const id = needId(step.id, "step", seen);
    if (!id.ok) return id;
    if (typeof step.num !== "number" || !Number.isInteger(step.num) || step.num < 1 || step.num > 999) {
      return { ok: false, error: "roadmap step number must be an integer from 1 to 999" };
    }
    if (nums.has(step.num)) return { ok: false, error: "Duplicate roadmap step number" };
    nums.add(step.num);
    const title = cleanText(step.title, LIMITS.stepTitle, "Roadmap step");
    if (!title.ok) return title;
    const detail = optText(step.detail, LIMITS.stepDetail, "Roadmap step detail", true);
    if (!detail.ok) return detail;
    if (!ROADMAP.stepStatus.includes(step.status)) return { ok: false, error: "roadmap step status is invalid" };
    const row = { id: id.id, num: step.num, title: title.value, status: step.status };
    putText(row, "detail", detail.value);
    out.push(row);
  }
  out.sort((a, b) => a.num - b.num);
  return { ok: true, value: out };
}

function validateItems(items, stepIds) {
  if (items == null) return { ok: true, value: [] };
  if (!Array.isArray(items)) return { ok: false, error: "open items must be a list" };
  if (items.length > LIMITS.itemsPerProject) return { ok: false, error: "Too many open items" };
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: "open item is invalid" };
    const id = needId(item.id, "item", seen);
    if (!id.ok) return id;
    const title = cleanText(item.title, LIMITS.itemTitle, "Item title");
    if (!title.ok) return title;
    const detail = optText(item.detail, LIMITS.itemDetail, "Item detail", true);
    if (!detail.ok) return detail;
    if (!ROADMAP.kinds.includes(item.kind)) return { ok: false, error: "open item kind is invalid" };
    if (!ROADMAP.groups.includes(item.group)) return { ok: false, error: "open item group is invalid" };
    let stepId = "";
    if (item.step_id != null && item.step_id !== "") {
      if (typeof item.step_id !== "string" || !ID_RE.test(item.step_id) || !stepIds.has(item.step_id)) {
        return { ok: false, error: "open item step does not match a roadmap step" };
      }
      stepId = item.step_id;
    }
    const owner = optText(item.owner, LIMITS.owner, "Owner");
    if (!owner.ok) return owner;
    if (typeof item.done !== "boolean") return { ok: false, error: "open item done must be true or false" };
    const row = { id: id.id, title: title.value, kind: item.kind, group: item.group, done: item.done };
    putText(row, "detail", detail.value);
    putText(row, "step_id", stepId);
    putText(row, "owner", owner.value);
    out.push(row);
  }
  return { ok: true, value: out };
}

function validateChanges(changes) {
  if (changes == null) return { ok: true, value: [] };
  if (!Array.isArray(changes)) return { ok: false, error: "recent changes must be a list" };
  if (changes.length > LIMITS.changesPerProject) return { ok: false, error: "Too many recent changes" };
  const seen = new Set();
  const out = [];
  for (const change of changes) {
    if (!change || typeof change !== "object" || Array.isArray(change)) return { ok: false, error: "recent change is invalid" };
    const id = needId(change.id, "change", seen);
    if (!id.ok) return id;
    const date = parseDate(change.date);
    if (!date) return { ok: false, error: "recent change date must be YYYY-MM-DD" };
    const text = cleanText(change.text, LIMITS.changeText, "Recent change");
    if (!text.ok) return text;
    out.push({ id: id.id, date, text: text.value });
  }
  return { ok: true, value: out };
}

function validateIdeas(ideas) {
  if (ideas == null) return { ok: true, value: [] };
  if (!Array.isArray(ideas)) return { ok: false, error: "ideas must be a list" };
  if (ideas.length > LIMITS.ideasPerProject) return { ok: false, error: "Too many ideas" };
  const seen = new Set();
  const out = [];
  for (const idea of ideas) {
    if (!idea || typeof idea !== "object" || Array.isArray(idea)) return { ok: false, error: "idea is invalid" };
    const id = needId(idea.id, "idea", seen);
    if (!id.ok) return id;
    const text = optText(idea.text, LIMITS.ideaText, "Idea", true);
    if (!text.ok) return text;
    if (!text.value) return { ok: false, error: "Idea is required" };
    if (!ROADMAP.ideaTypes.includes(idea.type)) return { ok: false, error: "idea type is invalid" };
    const context = idea.context == null || idea.context === "" ? "General" : idea.context;
    if (!ROADMAP.ideaContexts.includes(context)) return { ok: false, error: "idea context is invalid" };
    if (idea.created_at != null && idea.created_at !== "" && !validStamp(idea.created_at)) {
      return { ok: false, error: "idea time is invalid" };
    }
    if (idea.archived != null && typeof idea.archived !== "boolean") {
      return { ok: false, error: "idea archived must be true or false" };
    }
    const row = { id: id.id, text: text.value, type: idea.type, context };
    if (idea.created_at) row.created_at = idea.created_at;
    if (idea.archived === true) row.archived = true;
    out.push(row);
  }
  return { ok: true, value: out };
}

function validateOneProject(proj, seen) {
  if (!proj || typeof proj !== "object" || Array.isArray(proj)) return { ok: false, error: "project is invalid" };
  const id = needId(proj.id, "project", seen);
  if (!id.ok) return id;
  const name = cleanText(proj.name, LIMITS.habitName, "Project name");
  if (!name.ok) return name;
  const phase = optText(proj.phase, LIMITS.phase, "Phase");
  if (!phase.ok) return phase;
  const subtitle = optText(proj.subtitle, LIMITS.subtitle, "Subtitle");
  if (!subtitle.ok) return subtitle;
  const target = optText(proj.target, LIMITS.target, "Target");
  if (!target.ok) return target;
  const sessionNote = optText(proj.session_note, LIMITS.sessionNote, "Session note");
  if (!sessionNote.ok) return sessionNote;
  const actions = validateActions(proj.actions);
  if (!actions.ok) return actions;
  const steps = validateSteps(proj.steps);
  if (!steps.ok) return steps;
  const items = validateItems(proj.items, new Set(steps.value.map((step) => step.id)));
  if (!items.ok) return items;
  const changes = validateChanges(proj.changes);
  if (!changes.ok) return changes;
  const ideas = validateIdeas(proj.ideas);
  if (!ideas.ok) return ideas;
  const row = { id: id.id, name: name.value, actions: actions.value };
  putText(row, "phase", phase.value);
  putText(row, "subtitle", subtitle.value);
  putText(row, "target", target.value);
  putText(row, "session_note", sessionNote.value);
  if (steps.value.length) row.steps = steps.value;
  if (items.value.length) row.items = items.value;
  if (changes.value.length) row.changes = changes.value;
  if (ideas.value.length) row.ideas = ideas.value;
  return { ok: true, value: row };
}

function validateProjects(areas) {
  if (!Array.isArray(areas)) return { ok: false, error: "projects must be a list" };
  if (areas.length > LIMITS.areas) return { ok: false, error: "Too many project areas" };
  const aseen = new Set();
  const out = [];
  for (const area of areas) {
    if (!area || typeof area !== "object" || Array.isArray(area)) return { ok: false, error: "project area is invalid" };
    const id = needId(area.id, "area", aseen);
    if (!id.ok) return id;
    const name = cleanText(area.name, LIMITS.name, "Area name");
    if (!name.ok) return name;
    if (!Array.isArray(area.projects)) return { ok: false, error: "area projects must be a list" };
    if (area.projects.length > LIMITS.projectsPerArea) return { ok: false, error: "Too many projects in an area" };
    const pseen = new Set();
    const projects = [];
    for (const proj of area.projects) {
      const one = validateOneProject(proj, pseen);
      if (!one.ok) return one;
      projects.push(one.value);
    }
    out.push({ id: id.id, name: name.value, projects });
  }
  return { ok: true, value: out };
}

function validateObjectives(items, pillarIds) {
  if (!Array.isArray(items)) return { ok: false, error: "objectives must be a list" };
  if (items.length > LIMITS.objectives) return { ok: false, error: "Too many objectives" };
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: "objective is invalid" };
    const id = needId(item.id, "objective", seen);
    if (!id.ok) return id;
    if (typeof item.pillar_id !== "string" || !pillarIds.has(item.pillar_id)) {
      return { ok: false, error: "objective must belong to a pillar" };
    }
    const text = cleanText(item.text, LIMITS.objective, "Objective");
    if (!text.ok) return text;
    if (typeof item.done !== "boolean") return { ok: false, error: "objective done must be true or false" };
    out.push({ id: id.id, pillar_id: item.pillar_id, text: text.value, done: item.done });
  }
  return { ok: true, value: out };
}

function optionalText(value, max, label) {
  if (value == null) return { ok: true, value: "" };
  return cleanText(value, max, label, { allowEmpty: true });
}

function validateDirectory(groups) {
  if (!Array.isArray(groups)) return { ok: false, error: "directory must be a list" };
  if (groups.length > LIMITS.directoryGroups) return { ok: false, error: "Too many directory groups" };
  const gseen = new Set();
  const bseen = new Set();
  const out = [];
  for (const g of groups) {
    if (!g || typeof g !== "object" || Array.isArray(g)) return { ok: false, error: "directory group is invalid" };
    const id = needId(g.id, "directory group", gseen);
    if (!id.ok) return id;
    const heading = cleanText(g.heading, LIMITS.name, "Directory heading");
    if (!heading.ok) return heading;
    if (!Array.isArray(g.bots)) return { ok: false, error: "directory group bots must be a list" };
    if (g.bots.length > LIMITS.botsPerGroup) return { ok: false, error: "Too many bots in a directory group" };
    const bots = [];
    for (const b of g.bots) {
      if (!b || typeof b !== "object" || Array.isArray(b)) return { ok: false, error: "directory bot is invalid" };
      const bid = needId(b.id, "directory bot", bseen);
      if (!bid.ok) return bid;
      const name = cleanText(b.name, LIMITS.habitName, "Bot name");
      if (!name.ok) return name;
      const role = cleanText(b.role, LIMITS.directoryRole, "Bot role");
      if (!role.ok) return role;
      const bot = { id: bid.id, name: name.value, role: role.value };
      for (const [key, max, label] of [
        ["project", LIMITS.name, "Bot project"],
        ["status", LIMITS.directoryStatus, "Bot status"],
        ["note", LIMITS.directoryNote, "Bot note"],
      ]) {
        const t = optionalText(b[key], max, label);
        if (!t.ok) return t;
        if (t.value) bot[key] = t.value;
      }
      const link = optionalText(b.link, LIMITS.directoryLink, "Bot link");
      if (!link.ok) return link;
      if (link.value) {
        if (!/^(grokbot:\/\/|https:\/\/)[^\s]+$/.test(link.value)) {
          return { ok: false, error: "Bot link must be a grokbot:// or https:// link" };
        }
        bot.link = link.value;
      }
      bots.push(bot);
    }
    out.push({ id: id.id, heading: heading.value, bots });
  }
  return { ok: true, value: out };
}

const CONFIG_KEYS = ["mission", "verse", "location", "timeline", "pillars", "projects", "objectives", "directory"];

export function applyConfig(existing, patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return { ok: false, error: "JSON object required" };
  const touched = CONFIG_KEYS.filter((k) => patch[k] !== undefined);
  if (!touched.length) return { ok: false, error: "Nothing to save" };
  const base = existing || {
    mission: "",
    verse: { reference: "", text: "" },
    location: { name: "", lat: 0, lon: 0 },
    timeline: [],
    pillars: [],
    projects: [],
    objectives: [],
  };
  const next = {
    mission: base.mission,
    verse: base.verse,
    location: base.location,
    timeline: base.timeline,
    pillars: base.pillars,
    projects: base.projects,
    objectives: base.objectives,
  };
  // Keep any stored directory; only a patch that includes it replaces it.
  if (base.directory !== undefined) next.directory = base.directory;
  if (patch.mission !== undefined) {
    const mission = cleanText(patch.mission, LIMITS.mission, "Mission", { multiline: true });
    if (!mission.ok) return mission;
    next.mission = mission.value;
  }
  if (patch.verse !== undefined) {
    const verse = validateVerse(patch.verse);
    if (!verse.ok) return verse;
    next.verse = verse.value;
  }
  if (patch.location !== undefined) {
    const location = validateLocation(patch.location);
    if (!location.ok) return location;
    next.location = location.value;
  }
  if (patch.timeline !== undefined) {
    const timeline = validateTimeline(patch.timeline);
    if (!timeline.ok) return timeline;
    next.timeline = timeline.value;
  }
  if (patch.pillars !== undefined) {
    const pillars = validatePillars(patch.pillars);
    if (!pillars.ok) return pillars;
    next.pillars = pillars.value;
  }
  if (patch.projects !== undefined) {
    const projects = validateProjects(patch.projects);
    if (!projects.ok) return projects;
    next.projects = projects.value;
  }
  if (patch.directory !== undefined) {
    const directory = validateDirectory(patch.directory);
    if (!directory.ok) return directory;
    next.directory = directory.value;
  }
  if (!next.mission || !String(next.mission).trim()) return { ok: false, error: "Mission is required" };
  const verse = validateVerse(next.verse);
  if (!verse.ok) return verse;
  next.verse = verse.value;
  const location = validateLocation(next.location);
  if (!location.ok) return location;
  next.location = location.value;
  if (patch.objectives !== undefined || patch.pillars !== undefined) {
    const pillarIds = new Set(next.pillars.map((p) => p.id));
    const objectives = validateObjectives(patch.objectives !== undefined ? patch.objectives : next.objectives, pillarIds);
    if (!objectives.ok) return objectives;
    next.objectives = objectives.value;
  }
  return { ok: true, config: next };
}

function validateTop3(top3) {
  if (!Array.isArray(top3) || top3.length > 3) return { ok: false, error: "top3 must be a list of up to 3 lines" };
  const out = [];
  for (const item of top3) {
    const text = cleanText(item, LIMITS.top3Item, "Top 3", { allowEmpty: true });
    if (!text.ok) return text;
    out.push(text.value);
  }
  return { ok: true, value: out };
}

export function emptyDay(date) {
  return {
    date,
    checks: {},
    top3: [],
    top3_done: [],
    reflection: { saw_god: "", fell_short: "" },
    note: "",
    completion_pct: null,
    habit_total: null,
    habit_done: null,
    scored: null,
    empty: true,
  };
}

export function mergeCheckin(existing, patch, habitIds) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return { ok: false, error: "JSON object required" };
  const fields = ["checks", "top3", "top3_done", "reflection", "note"];
  if (!fields.some((k) => patch[k] !== undefined)) return { ok: false, error: "Nothing to save" };

  const checks = {};
  const prior = existing && existing.checks && typeof existing.checks === "object" ? existing.checks : {};
  for (const [k, v] of Object.entries(prior)) {
    if (ID_RE.test(k) && typeof v === "boolean") checks[k] = v;
  }
  if (patch.checks !== undefined) {
    if (!patch.checks || typeof patch.checks !== "object" || Array.isArray(patch.checks)) {
      return { ok: false, error: "checks must be an object of true or false" };
    }
    const entries = Object.entries(patch.checks);
    if (entries.length > LIMITS.checks) return { ok: false, error: "Too many checks" };
    for (const [id, val] of entries) {
      if (!ID_RE.test(id)) return { ok: false, error: "Invalid habit id" };
      if (typeof val !== "boolean") return { ok: false, error: "checks values must be true or false" };
      checks[id] = val;
    }
    if (Object.keys(checks).length > 100) return { ok: false, error: "Too many checks" };
  }

  let top3 = Array.isArray(existing && existing.top3) ? existing.top3.slice(0, 3) : [];
  let top3Done = Array.isArray(existing && existing.top3_done) ? existing.top3_done.slice(0, top3.length) : [];
  if (patch.top3 !== undefined) {
    const parsed = validateTop3(patch.top3);
    if (!parsed.ok) return parsed;
    top3 = parsed.value;
    const nextDone = [];
    for (let i = 0; i < top3.length; i++) nextDone.push(top3Done[i] === true);
    top3Done = nextDone;
  }
  if (patch.top3_done !== undefined) {
    if (!Array.isArray(patch.top3_done) || patch.top3_done.length !== top3.length) {
      return { ok: false, error: "top3_done must match top3" };
    }
    for (const x of patch.top3_done) {
      if (typeof x !== "boolean") return { ok: false, error: "top3_done values must be true or false" };
    }
    top3Done = patch.top3_done.slice();
  }

  const reflection = {
    saw_god: existing && existing.reflection && typeof existing.reflection.saw_god === "string" ? existing.reflection.saw_god : "",
    fell_short: existing && existing.reflection && typeof existing.reflection.fell_short === "string" ? existing.reflection.fell_short : "",
  };
  if (patch.reflection !== undefined) {
    if (!patch.reflection || typeof patch.reflection !== "object" || Array.isArray(patch.reflection)) {
      return { ok: false, error: "reflection must be an object" };
    }
    if (patch.reflection.saw_god !== undefined) {
      const t = cleanText(patch.reflection.saw_god, LIMITS.reflection, "Where I saw God today", { allowEmpty: true, multiline: true });
      if (!t.ok) return t;
      reflection.saw_god = t.value;
    }
    if (patch.reflection.fell_short !== undefined) {
      const t = cleanText(patch.reflection.fell_short, LIMITS.reflection, "Where I fell short", { allowEmpty: true, multiline: true });
      if (!t.ok) return t;
      reflection.fell_short = t.value;
    }
  }

  let note = existing && typeof existing.note === "string" ? existing.note : "";
  if (patch.note !== undefined) {
    const t = cleanText(patch.note, LIMITS.note, "Note", { allowEmpty: true, multiline: true });
    if (!t.ok) return t;
    note = t.value;
  }

  const score = scoreDay(checks, habitIds);
  return {
    ok: true,
    day: {
      checks,
      top3,
      top3_done: top3Done,
      reflection,
      note,
      completion_pct: score.pct,
      habit_total: score.total,
      habit_done: score.done,
      scored: score.ids,
      empty: false,
    },
  };
}

export function validateReview(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "JSON object required" };
  const week = parseDate(body.week_of);
  if (!week) return { ok: false, error: "week_of must be YYYY-MM-DD" };
  if (!isSunday(week)) return { ok: false, error: "week_of must be a Sunday" };
  const wins = cleanText(body.wins == null ? "" : body.wins, LIMITS.review, "Wins", { allowEmpty: true, multiline: true });
  if (!wins.ok) return wins;
  const slipped = cleanText(body.slipped == null ? "" : body.slipped, LIMITS.review, "What slipped", { allowEmpty: true, multiline: true });
  if (!slipped.ok) return slipped;
  const next = cleanText(body.next_focus == null ? "" : body.next_focus, LIMITS.review, "Next week's focus", { allowEmpty: true, multiline: true });
  if (!next.ok) return next;
  return { ok: true, review: { week_of: week, wins: wins.value, slipped: slipped.value, next_focus: next.value } };
}
