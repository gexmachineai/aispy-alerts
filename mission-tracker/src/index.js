import { PAGE_HTML } from "./page.js";
import {
  applyConfig,
  defaultRange,
  etDate,
  parseDate,
  safeEq,
  validateRange,
  validateReview,
  LIMITS,
} from "./logic.js";
import { getDay, getState, loadConfig, saveCheckin, saveConfig, saveReview } from "./store.js";

const USER = "fern";
const AUTH_CHALLENGE = { "WWW-Authenticate": 'Basic realm="Mission Tracker", charset="UTF-8"' };

export const SEC = {
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; connect-src 'self'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
  "X-Frame-Options": "DENY",
};

export function basicHeader(user, password) {
  const bytes = new TextEncoder().encode(`${user}:${password}`);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return "Basic " + btoa(bin);
}

function json(data, status = 200, extra) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...SEC, ...(extra || {}) },
  });
}

function text(body, status, extra) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...SEC, ...(extra || {}) },
  });
}

function slugState(env) {
  const raw = env && env.MT_SLUG;
  if (raw == null || raw === "") return { slug: "" };
  if (typeof raw !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(raw)) return { error: true };
  return { slug: raw };
}

function routeRest(rest) {
  if (rest.length > 1 && rest.endsWith("/")) rest = rest.replace(/\/+$/, "");
  if (rest === "" || rest === "/") return { type: "app" };
  if (
    rest === "/api/state" ||
    rest === "/api/checkin" ||
    rest === "/api/config" ||
    rest === "/api/review" ||
    /^\/api\/day\/\d{4}-\d{2}-\d{2}$/.test(rest)
  ) {
    return { type: "api", path: rest };
  }
  return { type: "miss" };
}

export function routePath(pathname, env) {
  const path = pathname || "/";
  const slug = slugState(env);
  const mounted = /^\/m\/([^/]+)(\/.*)?$/.exec(path);
  if (mounted) {
    if (slug.error || !slug.slug || !safeEq(mounted[1], slug.slug)) return { type: "gone" };
    if (!mounted[2]) return { type: "redirect" };
    return routeRest(mounted[2]);
  }
  return routeRest(path);
}

function authorized(request, env, mode) {
  const header = request.headers.get("Authorization") || "";
  const pw = typeof env.MT_PASSWORD === "string" ? env.MT_PASSWORD : "";
  const key = typeof env.MT_API_KEY === "string" ? env.MT_API_KEY : "";
  const basicOk = pw.length > 0 && safeEq(header, basicHeader(USER, pw));
  const bearerOk = mode === "api" && key.length > 0 && safeEq(header, `Bearer ${key}`);
  return basicOk || bearerOk;
}

async function readJson(request) {
  let raw;
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, error: "Invalid body" };
  }
  if (new TextEncoder().encode(raw).length > LIMITS.bodyBytes) return { ok: false, status: 413, error: "Request is too large" };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON" };
  }
  return { ok: true, data };
}

function publicError(err) {
  console.error("mission-tracker request failed");
  const status = err && err.status ? err.status : 500;
  const error = err && err.publicMessage ? err.publicMessage : "Something went wrong";
  return json({ ok: false, error }, status);
}

async function handleApi(request, env, path, url) {
  const method = request.method;
  try {
    if (method === "GET" && path === "/api/state") {
      const qf = url.searchParams.get("from");
      const qt = url.searchParams.get("to");
      let range;
      if (qf == null && qt == null) range = defaultRange(etDate());
      else if (qf == null || qt == null) return json({ ok: false, error: "from and to are both required" }, 400);
      else {
        range = validateRange(qf, qt);
        if (!range.ok) return json({ ok: false, error: range.error }, 400);
      }
      const today = etDate();
      const state = await getState(env, range.from, range.to);
      return json({ ok: true, today, range: { from: range.from, to: range.to }, ...state });
    }

    const dayMatch = method === "GET" ? /^\/api\/day\/(\d{4}-\d{2}-\d{2})$/.exec(path) : null;
    if (dayMatch) {
      const date = parseDate(dayMatch[1]);
      if (!date) return json({ ok: false, error: "Invalid date" }, 400);
      const day = await getDay(env, date);
      return json({ ok: true, day });
    }

    if (method === "POST" && path === "/api/checkin") {
      const body = await readJson(request);
      if (!body.ok) return json({ ok: false, error: body.error }, body.status);
      const rawDate = body.data && body.data.date;
      const date = rawDate == null || rawDate === "" ? etDate() : parseDate(rawDate);
      if (!date) return json({ ok: false, error: "Invalid date" }, 400);
      const saved = await saveCheckin(env, date, body.data);
      if (!saved.ok) return json({ ok: false, error: saved.error }, 400);
      return json({ ok: true, day: saved.day });
    }

    if ((method === "POST" || method === "PATCH") && path === "/api/config") {
      const body = await readJson(request);
      if (!body.ok) return json({ ok: false, error: body.error }, body.status);
      const existing = await loadConfig(env);
      const applied = applyConfig(existing, body.data);
      if (!applied.ok) return json({ ok: false, error: applied.error }, 400);
      const config = await saveConfig(env, applied.config);
      return json({ ok: true, config });
    }

    if (method === "POST" && path === "/api/review") {
      const body = await readJson(request);
      if (!body.ok) return json({ ok: false, error: body.error }, body.status);
      const parsed = validateReview(body.data);
      if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400);
      const review = await saveReview(env, parsed.review);
      return json({ ok: true, review });
    }

    if (path.startsWith("/api/")) return json({ ok: false, error: "Method not allowed" }, 405);
    return json({ ok: false, error: "Not found" }, 404);
  } catch (err) {
    return publicError(err);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const routed = routePath(url.pathname, env);
    if (routed.type === "gone") return text("Not found", 404);
    if (routed.type === "redirect") {
      return text("", 302, { Location: url.pathname + "/" + url.search });
    }

    if (routed.type === "api") {
      if (!authorized(request, env, "api")) return json({ ok: false, error: "Unauthorized" }, 401, AUTH_CHALLENGE);
      return handleApi(request, env, routed.path, url);
    }

    if (routed.type === "app") {
      if (!authorized(request, env, "page")) {
        return text("Unauthorized", 401, AUTH_CHALLENGE);
      }
      if (request.method !== "GET" && request.method !== "HEAD") return text("Method not allowed", 405);
      return new Response(request.method === "HEAD" ? null : PAGE_HTML, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", ...SEC },
      });
    }

    if (!authorized(request, env, "page")) {
      return text("Unauthorized", 401, AUTH_CHALLENGE);
    }
    return text("Not found", 404);
  },
};
