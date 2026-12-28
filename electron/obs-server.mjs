import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeLanguage } from "./i18n.mjs";

export const OBS_HOST = "127.0.0.1";
export const OBS_PORT = 48921;
export const OBS_DPS_WIDTH = 460;
export const OBS_DPS_HEIGHT = 260;

const allowedDpsOrigins = new Set(["http://tauri.localhost", "http://localhost:1420"]);
const maxDpsBodyBytes = 128 * 1024;
const maxDpsAppearanceBodyBytes = 3 * 1024 * 1024;
const dpsSnapshotMaxAgeMs = 7_000;
const dpsMetrics = new Set(["dps", "totalDamage", "damageReceived", "hps", "totalHeal", "stagger"]);
const bbThemes = new Set(["abyss", "shugo", "dimension", "frost", "emerald", "crimson", "nebula", "terminal", "chronicle", "forge", "sakura", "clear", "voltfox", "lantern", "reef"]);
const dpsAppearanceColors = ["accent", "accentSoft", "border", "panelGlow", "cardBase", "metricDps", "metricTotalDamage", "metricDamageReceived", "metricHps", "gold", "cyan"];

export function cleanObsDisplay(input) {
  const keys = ["avatar", "identity", "stats", "shugo", "invasion", "abyss", "dpsMeter", "od", "rage"];
  return Object.fromEntries(keys.map(function(key) { return [key, input?.[key] !== false]; }));
}

const staticFiles = new Map([
  ["/", ["electron", "obs.html"]],
  ["/overlay", ["electron", "obs.html"]],
  ["/dps", ["electron", "obs-dps.html"]],
  ["/obs.css", ["electron", "obs.css"]],
  ["/obs.js", ["electron", "obs.js"]],
  ["/obs-dps.css", ["electron", "obs-dps.css"]],
  ["/obs-dps.js", ["electron", "obs-dps.js"]],
  ["/i18n.mjs", ["electron", "i18n.mjs"]],
  ["/translations.mjs", ["electron", "translations.mjs"]],
  ["/typography.css", ["electron", "typography.css"]],
  ["/compact-typography.css", ["electron", "compact-typography.css"]],
  ["/assets/fonts/Inter.ttf", ["assets", "fonts", "Inter.ttf"]],
  ["/assets/aion2/odyle.png", ["assets", "aion2", "odyle.png"]],
  ["/assets/brand/logo.png", ["assets", "brand", "logo.png"]],
  ["/assets/aion2/class_icon_gladiator.png", ["assets", "aion2", "class_icon_gladiator.png"]],
  ["/assets/aion2/class_icon_templar.png", ["assets", "aion2", "class_icon_templar.png"]],
  ["/assets/aion2/class_icon_ranger.png", ["assets", "aion2", "class_icon_ranger.png"]],
  ["/assets/aion2/class_icon_assassin.png", ["assets", "aion2", "class_icon_assassin.png"]],
  ["/assets/aion2/class_icon_sorcerer.png", ["assets", "aion2", "class_icon_sorcerer.png"]],
  ["/assets/aion2/class_icon_elementalist.png", ["assets", "aion2", "class_icon_elementalist.png"]],
  ["/assets/aion2/class_icon_cleric.png", ["assets", "aion2", "class_icon_cleric.png"]],
  ["/assets/aion2/class_icon_chanter.png", ["assets", "aion2", "class_icon_chanter.png"]],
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

function sanitizeText(value, maxLength) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength);
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(1_000_000_000_000_000, Math.max(0, number)) : fallback;
}

function sanitizeRage(input){
  const r=input.rage;
  if(!r || !Number.isFinite(r.time) || r.time!==input.battleTimeMs || !(r.time>0) ||
     !Number.isSafeInteger(r.limit) || r.limit>86400 || r.limit*1000<=r.time ||
     input.targetIsBoss!==true || !Number.isFinite(input.targetMaxHp) || !(input.targetMaxHp>0) ||
     !Number.isFinite(input.targetCurrentHp) || !(input.targetCurrentHp>0)) return null;
  const estimate=Number.isFinite(r.estimate)&&r.estimate>r.time&&r.estimate<86400000?r.estimate:null;
  return {left:Math.ceil(r.limit-r.time/1000),kill:estimate?Math.ceil((estimate-r.time)/1000):null,
    margin:estimate?Math.floor(r.limit-estimate/1000):null};
}

export function sanitizeDpsSnapshot(input) {
  if (!input || typeof input !== "object" || !Array.isArray(input.rows)) return null;
  const metric = dpsMetrics.has(input.metric) ? input.metric : "dps";
  const metricValue = function(row) {
    if (metric === "totalDamage") return row.amount;
    if (metric === "damageReceived") return row.damageReceived;
    if (metric === "hps") return row.hps;
    if (metric === "totalHeal") return row.healAmount;
    if (metric === "stagger") return row.stagger;
    return row.dps;
  };
  const sortedRows = input.rows.slice(0, 40).map(function(row, index) {
    if (!row || typeof row !== "object") return null;
    const name = sanitizeText(row.name, 48);
    if (!name) return null;
    return {
      id: sanitizeText(row.id ?? index, 24),
      name: name,
      job: sanitizeText(row.job, 32),
      dps: safeNumber(row.dps),
      amount: safeNumber(row.amount),
      damageReceived: safeNumber(row.damageReceived),
      hps: safeNumber(row.hps),
      healAmount: safeNumber(row.healAmount),
      stagger: safeNumber(row.stagger),
      combatPower: safeNumber(row.combatPower),
      gearScore: safeNumber(row.gearScore),
      deaths: Math.min(999, Math.round(safeNumber(row.deaths))),
      isLocalPlayer: row.isLocalPlayer === true,
      isOthers: row.isOthers === true
    };
  }).filter(Boolean).sort(function(a, b) {
    const difference = metricValue(b) - metricValue(a);
    return (input.sortAsc === true ? -difference : difference) || b.dps - a.dps;
  });
  const limit = Math.min(30, Math.max(1, Math.round(safeNumber(input.playerLimit, 10))));
  const topRows = sortedRows.slice(0, limit);
  const localRow = sortedRows.find(function(row) { return row.isLocalPlayer; });
  const rows = localRow && !topRows.some(function(row) { return row.isLocalPlayer; })
    ? [...topRows, localRow].sort(function(a, b) {
      const difference = metricValue(b) - metricValue(a);
      if (input.pinMeToTop === true && (a.isLocalPlayer || b.isLocalPlayer)) return a.isLocalPlayer ? -1 : 1;
      return (input.sortAsc === true ? -difference : difference) || b.dps - a.dps;
    })
    : topRows;
  if (input.pinMeToTop === true) rows.sort(function(a, b) {
    if (a.isLocalPlayer !== b.isLocalPlayer) return a.isLocalPlayer ? -1 : 1;
    const difference = metricValue(b) - metricValue(a);
    return (input.sortAsc === true ? -difference : difference) || b.dps - a.dps;
  });
  const totalDamage = sortedRows.reduce(function(sum, row) { return sum + row.amount; }, 0);
  for (const row of rows) row.share = totalDamage > 0 ? Math.min(100, row.amount / totalDamage * 100) : 0;
  return {
    targetName: sanitizeText(input.targetName, 100),
    battleTimeMs: Math.min(7 * 24 * 60 * 60_000, Math.round(safeNumber(input.battleTimeMs))),
    targetIsBoss: input.targetIsBoss === true,
    targetMaxHp: Math.round(safeNumber(input.targetMaxHp)),
    targetCurrentHp: Number.isFinite(Number(input.targetCurrentHp)) ? Math.round(Number(input.targetCurrentHp)) : -1,
    targetTotalDamage: Math.round(safeNumber(input.targetTotalDamage)),
    totalDps: safeNumber(input.totalDps),
    showBossStagger: input.showBossStagger===true,
    targetStaggerPct: Number.isFinite(input.targetStaggerPct) && input.targetStaggerPct>=0 ? Math.min(100,input.targetStaggerPct) : -1,
    od: input.od?.remembered!==true && [input.od?.basic,input.od?.charged].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=4294967295)
      ? {basic:input.od.basic,charged:input.od.charged,remembered:input.od.remembered===true}:null,
    rage: sanitizeRage(input),
    metric: metric,
    extras: Array.isArray(input.extras) ? input.extras.filter(function(value) { return dpsMetrics.has(value) && value !== metric; }).slice(0, 5) : [],
    partyStat: ["combatPower", "gearScore", "both", "off"].includes(input.partyStat) ? input.partyStat : "combatPower",
    showRank: input.showRank !== false,
    showTotalDps: input.showTotalDps !== false,
    showDeaths: input.showDeaths === true,
    showDpsSuffix: input.showDpsSuffix !== false,
    roundDps: input.roundDps !== false,
    statColours: input.statColours !== false,
    namesBold: input.namesBold !== false,
    dpsBold: input.dpsBold !== false,
    rows: rows
  };
}

function safeCssColor(value) {
  const color = String(value || "").trim();
  if (/^#[\da-f]{3,8}$/i.test(color)) return color;
  if (/^rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*[\d.]+)?\s*\)$/i.test(color)) return color;
  return "";
}

export function sanitizeDpsAppearance(input) {
  if (!input || typeof input !== "object") return null;
  const colors = {};
  for (const key of dpsAppearanceColors) {
    const value = safeCssColor(input.colors?.[key]);
    if (value) colors[key] = value;
  }
  const image = input.image && typeof input.image === "object" ? input.image : null;
  const dataUrl = typeof image?.dataUrl === "string" && image.dataUrl.length <= 2_500_000 && /^data:image\/webp;base64,[a-z\d+/]+=*$/i.test(image.dataUrl)
    ? image.dataUrl
    : "";
  const transform = typeof image?.transform === "string" && image.transform.length <= 160 && /^translate3d\(-?[\d.]+%,\s*-?[\d.]+%,\s*0(?:px)?\)\s+scale\([\d.]+\)\s+rotate\(-?[\d.]+deg\)$/.test(image.transform)
    ? image.transform
    : "translate3d(0%, 0%, 0) scale(1) rotate(0deg)";
  return {
    bbTheme: bbThemes.has(input.bbTheme) ? input.bbTheme : "abyss",
    colors: colors,
    font: ["Inter", "Segoe UI", "Arial", "Pretendard"].includes(input.font) ? input.font : "Segoe UI",
    image: dataUrl ? {
      dataUrl: dataUrl,
      fit: image.fit === "cover" ? "cover" : "contain",
      transform: transform,
      opacity: Math.min(1, Math.max(0.15, safeNumber(image.opacity, 0.74)))
    } : null
  };
}

async function readJsonBody(request, maxBytes = maxDpsBodyBytes) {
  const declaredLength = Number(request.headers["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    request.resume();
    return null;
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.byteLength;
    if (length > maxBytes) {
      request.resume();
      return null;
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { return undefined; }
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

export function obsDpsBrowserUrl(port = OBS_PORT) {
  return new URL("/dps", "http://" + OBS_HOST + ":" + String(port)).href;
}

export function createObsServer(options) {
  const root = options.root;
  const getSettings = options.getSettings;
  const getEventSchedule = options.getEventSchedule;
  const cache = new Map();
  let dpsSnapshot = null;
  let dpsSnapshotAt = 0;
  let dpsAppearance = sanitizeDpsAppearance({});
  let dpsAppearanceRevision = 0;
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
    let url;
    try {
      url = new URL(request.url || "/", "http://" + OBS_HOST);
    } catch {
      sendJson(response, 400, { error: "Invalid request URL." });
      return;
    }

    const origin = String(request.headers.origin || "");
    const corsHeaders = allowedDpsOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } : {};
    if (request.method === "OPTIONS" && ["/api/dps-config", "/api/dps-publish", "/api/dps-appearance"].includes(url.pathname)) {
      if (!allowedDpsOrigins.has(origin)) {
        sendJson(response, 403, { error: "Origin is not allowed." });
        return;
      }
      sendText(response, 204, "text/plain; charset=utf-8", "", {
        ...corsHeaders,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Private-Network": "true",
        "Access-Control-Max-Age": "600"
      });
      return;
    }

    if (url.pathname === "/api/dps-config" && request.method === "GET") {
      if (!allowedDpsOrigins.has(origin)) {
        sendJson(response, 403, { error: "Origin is not allowed." });
        return;
      }
      try {
        const settings = await getSettings();
        const enabled = settings.obs?.enabled === true && cleanObsDisplay(settings.obs.display).dpsMeter;
        sendText(response, 200, "application/json; charset=utf-8", JSON.stringify({ enabled: enabled }), corsHeaders);
      } catch {
        sendJson(response, 500, { error: "Could not load DPS source state." });
      }
      return;
    }

    if (url.pathname === "/api/dps-publish" && request.method === "POST") {
      if (!allowedDpsOrigins.has(origin)) {
        sendJson(response, 403, { error: "Origin is not allowed." });
        return;
      }
      if (!String(request.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
        request.resume();
        sendJson(response, 415, { error: "Expected a JSON DPS snapshot." });
        return;
      }
      try {
        const settings = await getSettings();
        if (settings.obs?.enabled !== true || !cleanObsDisplay(settings.obs.display).dpsMeter) {
          sendJson(response, 409, { error: "The DPS browser source is disabled." });
          return;
        }
        const body = await readJsonBody(request);
        if (body === null) {
          sendJson(response, 413, { error: "DPS snapshot is too large." });
          return;
        }
        const clean = sanitizeDpsSnapshot(body);
        if (!clean) {
          sendJson(response, 400, { error: "Invalid DPS snapshot." });
          return;
        }
        dpsSnapshot = clean;
        dpsSnapshotAt = Date.now();
        sendText(response, 204, "text/plain; charset=utf-8", "", corsHeaders);
      } catch {
        sendJson(response, 500, { error: "Could not publish the DPS snapshot." });
      }
      return;
    }

    if (url.pathname === "/api/dps-appearance" && request.method === "POST") {
      if (!allowedDpsOrigins.has(origin)) {
        sendJson(response, 403, { error: "Origin is not allowed." });
        return;
      }
      if (!String(request.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
        request.resume();
        sendJson(response, 415, { error: "Expected a JSON DPS appearance." });
        return;
      }
      try {
        const settings = await getSettings();
        if (settings.obs?.enabled !== true || !cleanObsDisplay(settings.obs.display).dpsMeter) {
          sendJson(response, 409, { error: "The DPS browser source is disabled." });
          return;
        }
        const body = await readJsonBody(request, maxDpsAppearanceBodyBytes);
        if (body === null) {
          sendJson(response, 413, { error: "DPS appearance is too large." });
          return;
        }
        const clean = sanitizeDpsAppearance(body);
        if (!clean) {
          sendJson(response, 400, { error: "Invalid DPS appearance." });
          return;
        }
        const serialized = JSON.stringify(clean);
        if (serialized !== JSON.stringify(dpsAppearance)) {
          dpsAppearance = clean;
          dpsAppearanceRevision = Date.now();
        }
        sendText(response, 204, "text/plain; charset=utf-8", "", corsHeaders);
      } catch {
        sendJson(response, 500, { error: "Could not publish the DPS appearance." });
      }
      return;
    }

    if (url.pathname === "/api/dps-appearance" && (request.method === "GET" || request.method === "HEAD")) {
      try {
        const settings = await getSettings();
        if (settings.obs?.enabled !== true || !cleanObsDisplay(settings.obs.display).dpsMeter) {
          sendJson(response, 409, { error: "The DPS browser source is disabled." }, request.method === "HEAD");
          return;
        }
        sendJson(response, 200, dpsAppearance, request.method === "HEAD");
      } catch {
        sendJson(response, 500, { error: "Could not load the DPS appearance." }, request.method === "HEAD");
      }
      return;
    }

    if (url.pathname === "/api/dps-state" && (request.method === "GET" || request.method === "HEAD")) {
      try {
        const settings = await getSettings();
        if (settings.obs?.enabled !== true) {
          sendJson(response, 503, { error: "The OBS browser source is disabled." }, request.method === "HEAD");
          return;
        }
        const enabled = cleanObsDisplay(settings.obs.display).dpsMeter;
        const connected = enabled && dpsSnapshotAt > 0 && Date.now() - dpsSnapshotAt <= dpsSnapshotMaxAgeMs;
        sendJson(response, 200, {
          enabled: enabled,
          connected: connected,
          updatedAt: connected ? dpsSnapshotAt : null,
          appearanceRevision: dpsAppearanceRevision,
          snapshot: connected && dpsSnapshot ? {...dpsSnapshot, od:settings.obs.display?.od===false?null:dpsSnapshot.od, rage:settings.obs.display?.rage===false?null:dpsSnapshot.rage} : null
        }, request.method === "HEAD");
      } catch {
        sendJson(response, 500, { error: "Could not load DPS data." }, request.method === "HEAD");
      }
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      sendJson(response, 405, { error: "Method not allowed." }, request.method === "HEAD");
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
