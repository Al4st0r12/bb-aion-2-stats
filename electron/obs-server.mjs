import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeLanguage } from "./i18n.mjs";

export const OBS_HOST = "127.0.0.1";
export const OBS_PORT = 48921;

export function cleanObsDisplay(input) {
  const keys = ["avatar", "identity", "stats", "shugo", "invasion", "abyss"];
  return Object.fromEntries(keys.map(function(key) { return [key, input?.[key] !== false]; }));
}

const staticFiles = new Map([
  ["/", ["electron", "obs.html"]],
  ["/overlay", ["electron", "obs.html"]],
  ["/obs.css", ["electron", "obs.css"]],
  ["/obs.js", ["electron", "obs.js"]],
  ["/i18n.mjs", ["electron", "i18n.mjs"]],
  ["/translations.mjs", ["electron", "translations.mjs"]],
  ["/typography.css", ["electron", "typography.css"]],
  ["/compact-typography.css", ["electron", "compact-typography.css"]],
  ["/assets/fonts/Inter.ttf", ["assets", "fonts", "Inter.ttf"]],
  ["/assets/brand/logo.png", ["assets", "brand", "logo.png"]],
  ["/assets/aion2/class_icon_brawler.png", ["assets", "aion2", "class_icon_brawler.png"]],
  ["/assets/aion2/shugo_festa_icon.png", ["assets", "aion2", "shugo_festa_icon.png"]],
  ["/assets/aion2/dimensional-invasion.png", ["assets", "aion2", "dimensional-invasion.png"]],
  ["/assets/aion2/abyss-corridor-icon.svg", ["assets", "aion2", "abyss-corridor-icon.svg"]]
]);

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".ttf", "font/ttf"],
  [".png", "image/png"],
  [".svg", "image/svg+xml; charset=utf-8"]
]);

function safeImageUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || (url.hostname !== "profileimg.plaync.com" && !url.hostname.endsWith(".playnccdn.com"))) return "";
    return url.href.slice(0, 1200);
  } catch {
    return "";
  }
}

function responseHeaders(contentType, extra = {}) {
  return {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...extra
  };
}

function sendText(response, status, contentType, body, extraHeaders = {}, headOnly = false) {
  const buffer = Buffer.from(body);
  response.writeHead(status, responseHeaders(contentType, {
    "Content-Length": String(buffer.byteLength),
    ...extraHeaders
  }));
  response.end(headOnly ? undefined : buffer);
}

function sendJson(response, status, body, headOnly = false) {
  sendText(response, status, "application/json; charset=utf-8", JSON.stringify(body), {}, headOnly);
}

function safeEventSchedule(schedule) {
  if (!schedule || typeof schedule !== "object") return null;
  const events = {};
  for (const id of ["shugo", "invasion", "abyss"]) {
    const event = schedule[id];
    if (!event || !Number.isFinite(event.targetMs) || !Number.isFinite(event.startsAtMs)) continue;
    events[id] = {
      phase: event.phase === "active" ? "active" : "upcoming",
      targetMs: event.targetMs,
      startsAtMs: event.startsAtMs
    };
  }
  if (Object.keys(events).length !== 3) return null;
  return {
    regionName: String(schedule.regionName || ""),
    timeZone: String(schedule.timeZone || "Europe/Berlin"),
    ...events
  };
}

function safeProfile(entry) {
  if (!entry || typeof entry !== "object") return null;
  const profile = entry.profile && typeof entry.profile === "object" ? entry.profile : {};
  const stats = entry.stats && typeof entry.stats === "object" ? entry.stats : null;
  return {
    name: String(stats?.name || profile.name || entry.label || "AION 2").slice(0, 80),
    className: String(stats?.className || "").slice(0, 50),
    level: Number.isFinite(stats?.level) ? Math.max(0, Math.round(stats.level)) : null,
    serverName: String(stats?.serverName || profile.server || "").slice(0, 80),
    combatPower: Number.isFinite(stats?.combatPower) ? Math.max(0, Math.round(stats.combatPower)) : null,
    gearScore: Number.isFinite(stats?.gearScore) ? Math.max(0, Math.round(stats.gearScore)) : null,
    profileImageUrl: safeImageUrl(stats?.profileImageUrl),
    fetchedAt: Number.isFinite(entry.fetchedAt) ? entry.fetchedAt : null
  };
}

export function obsBrowserUrl(profileId, port = OBS_PORT) {
  const url = new URL("/overlay", "http://" + OBS_HOST + ":" + String(port));
  if (profileId) url.searchParams.set("profileId", String(profileId).slice(0, 100));
  return url.href;
}

export function createObsServer(options) {
  const root = options.root;
  const getSettings = options.getSettings;
  const getEventSchedule = options.getEventSchedule;
  const cache = new Map();
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "connect-src 'self'",
    "img-src 'self' data: https://profileimg.plaync.com https://*.playnccdn.com",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join("; ");

  return createServer(async function(request, response) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      sendJson(response, 405, { error: "Method not allowed." }, request.method === "HEAD");
      return;
    }

    let url;
    try {
      url = new URL(request.url || "/", "http://" + OBS_HOST);
    } catch {
      sendJson(response, 400, { error: "Invalid request URL." }, request.method === "HEAD");
      return;
    }

    if (url.pathname === "/api/state") {
      try {
        const settings = await getSettings();
        if (settings.obs?.enabled !== true) {
          sendJson(response, 503, { error: "The OBS browser source is disabled." }, request.method === "HEAD");
          return;
        }
        const requestedId = String(url.searchParams.get("profileId") || settings.obs.profileId || settings.activeProfileId || "").slice(0, 100);
        const entry = settings.profiles.find(function(candidate) { return candidate.id === requestedId; });
        if (!entry) {
          sendJson(response, 404, { error: "Profile not found." }, request.method === "HEAD");
          return;
        }
        let schedule = null;
        try {
          schedule = safeEventSchedule(await getEventSchedule(entry.profile?.region || "eu"));
        } catch {}
        sendJson(response, 200, {
          language: normalizeLanguage(settings.language),
          profile: safeProfile(entry),
          events: schedule,
          display: cleanObsDisplay(settings.obs.display),
          overlay: {
            width: settings.overlay.width,
            height: settings.overlay.height
          }
        }, request.method === "HEAD");
      } catch {
        sendJson(response, 500, { error: "Could not load profile data." }, request.method === "HEAD");
      }
      return;
    }

    const relativeParts = staticFiles.get(url.pathname);
    if (!relativeParts) {
      sendJson(response, 404, { error: "Not found." }, request.method === "HEAD");
      return;
    }

    const filePath = join(root, ...relativeParts);
    try {
      let buffer = cache.get(filePath);
      if (!buffer) {
        buffer = await readFile(filePath);
        cache.set(filePath, buffer);
      }
      const headers = responseHeaders(contentTypes.get(filePath.slice(filePath.lastIndexOf("."))) || "application/octet-stream", {
        "Content-Length": String(buffer.byteLength),
        "Content-Security-Policy": csp,
        "Cross-Origin-Resource-Policy": "same-origin"
      });
      response.writeHead(200, headers);
      response.end(request.method === "HEAD" ? undefined : buffer);
    } catch {
      sendJson(response, 404, { error: "Not found." });
    }
  });
}
