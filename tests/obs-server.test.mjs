import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createObsServer, OBS_DPS_HEIGHT, OBS_DPS_WIDTH, sanitizeDpsAppearance, sanitizeDpsSnapshot } from "../electron/obs-server.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let enabled = true;
let dpsEnabled = true;
let requestedRegion = "";
const sampleSettings = {
  language: "en",
  activeProfileId: "profile-b",
  obs: { enabled: true, profileId: "profile-a", display: { dpsMeter: true } },
  overlay: { width: 410, height: 184 },
  profiles: [
    {
      id: "profile-a",
      label: "Public label",
      profile: { name: "Azyndralin", server: "Tiamat", region: "eu" },
      stats: {
        name: "Azyndralin", className: "Chanter", level: 45, serverName: "Tiamat",
        combatPower: 194560, gearScore: 2887,
        profileImageUrl: "https://profileimg.plaync.com/profile.png",
        notes: "PRIVATE_NOTE_SHOULD_NOT_LEAK", history: [{ value: 1 }]
      },
      fetchedAt: 1_800_000_000_000,
      notes: "PRIVATE_ENTRY_NOTE_SHOULD_NOT_LEAK",
      equipmentGoals: [{ text: "PRIVATE_GOAL_SHOULD_NOT_LEAK" }]
    },
    { id: "profile-b", profile: { name: "Other", server: "Katalam", region: "as" }, stats: { name: "Other", combatPower: 2, gearScore: 3 } }
  ]
};
const schedule = {
  regionName: "EUROPA", timeZone: "Europe/Berlin",
  shugo: { phase: "upcoming", startsAtMs: 1_800_000_060_000, targetMs: 1_800_000_060_000 },
  invasion: { phase: "active", startsAtMs: 1_800_000_030_000, targetMs: 1_800_000_210_000 },
  abyss: { phase: "upcoming", startsAtMs: 1_800_100_000_000, targetMs: 1_800_100_000_000 }
};

const server = createObsServer({
  root,
  getSettings: async function() { return { ...sampleSettings, obs: { ...sampleSettings.obs, enabled: enabled, display: { dpsMeter: dpsEnabled } } }; },
  getEventSchedule: async function(region) { requestedRegion = region; return schedule; }
});
let baseUrl = "";

before(async function() {
  await new Promise(function(resolveListen, reject) {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  baseUrl = "http://127.0.0.1:" + server.address().port;
});

after(async function() {
  server.closeAllConnections();
  await new Promise(function(resolveClose) { server.close(resolveClose); });
});

test("serves a transparent OBS page and only allowlisted files", async function() {
  const response = await fetch(baseUrl + "/overlay");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-security-policy"), /default-src 'self'/);
  assert.match(html, /id="obs-event-strip"/);
  assert.match(html, /id="obs-settings-button"/);
  const moduleResponse = await fetch(baseUrl + "/i18n.mjs");
  assert.equal(moduleResponse.status, 200);
  assert.match(moduleResponse.headers.get("content-type"), /^text\/javascript/);
  assert.equal((await fetch(baseUrl + "/obs.js")).status, 200);
  assert.equal((await fetch(baseUrl + "/dps")).status, 200);
  assert.equal(OBS_DPS_WIDTH, 460);
  assert.equal(OBS_DPS_HEIGHT, 260);
  assert.equal((await fetch(baseUrl + "/obs-dps.js")).status, 200);
  assert.equal((await fetch(baseUrl + "/obs-dps.css")).status, 200);
  const dpsHtml = await (await fetch(baseUrl + "/dps")).text();
  assert.match(dpsHtml, /dps-image-art/);
  assert.match(dpsHtml, /img-src 'self' data:/);
  assert.equal((await fetch(baseUrl + "/package.json")).status, 404);
  for (const asset of ["/assets/brand/logo.png", "/assets/aion2/class_icon_brawler.png", "/assets/aion2/class_icon_assassin.png", "/assets/aion2/shugo_festa_icon.png", "/assets/aion2/dimensional-invasion.png", "/assets/aion2/abyss-corridor-icon.svg"]) {
    assert.equal((await fetch(baseUrl + asset)).status, 200, asset);
  }
  const css = await fetch(baseUrl + "/obs.css");
  const styles = await css.text();
  assert.match(styles, /background:transparent/);
  assert.match(styles, /width:min\(var\(--overlay-width\),100%\)/);
  assert.match(styles, /height:min\(var\(--overlay-height\),100%\)/);
});

test("publishes a sanitized DPS snapshot for the dedicated OBS source", async function() {
  const origin = "http://tauri.localhost";
  const config = await fetch(baseUrl + "/api/dps-config", { headers: { Origin: origin } });
  assert.equal(config.status, 200);
  assert.equal((await config.json()).enabled, true);
  const preflight = await fetch(baseUrl + "/api/dps-publish", {
    method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal(preflight.headers.get("access-control-allow-private-network"), "true");
  const response = await fetch(baseUrl + "/api/dps-publish", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({
      targetName: "Testboss",
      battleTimeMs: 65_000,
      targetIsBoss: true,
      targetMaxHp: 1_000_000,
      targetCurrentHp: 620_000,
      targetTotalDamage: 380_000,
      targetStaggerPct: 24,
      privateSetting: "SHOULD_NOT_LEAK",
      rows: [
        { id: "10", name: "Azyndralin", job: "Assassin", dps: 20_000, amount: 300_000, isLocalPlayer: true, combatPower: 194_000 },
        { id: "11", name: "Other", job: "Gladiator", dps: 5_000, amount: 80_000 }
      ]
    })
  });
  assert.equal(response.status, 204);
  const stateText = await (await fetch(baseUrl + "/api/dps-state")).text();
  const state = JSON.parse(stateText);
  assert.equal(state.connected, true);
  assert.equal(state.snapshot.targetName, "Testboss");
  assert.equal(state.snapshot.rows[0].name, "Azyndralin");
  assert.equal(state.snapshot.metric, "dps");
  assert.equal(state.snapshot.rows[0].share, 78.94736842105263);
  assert.equal(stateText.includes("SHOULD_NOT_LEAK"), false);
  assert.equal((await fetch(baseUrl + "/api/dps-config", { headers: { Origin: "https://example.invalid" } })).status, 403);
  assert.equal((await fetch(baseUrl + "/api/dps-publish", {
    method: "POST", headers: { Origin: origin, "Content-Type": "text/plain" }, body: "{}"
  })).status, 415);
  dpsEnabled = false;
  assert.equal((await fetch(baseUrl + "/api/dps-state")).status, 200);
  assert.equal((await (await fetch(baseUrl + "/api/dps-state")).json()).enabled, false);
  assert.equal((await fetch(baseUrl + "/api/dps-publish", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ rows: [] })
  })).status, 409);
  dpsEnabled = true;
});

test("keeps the local player visible beside the selected tracker row limit", function() {
  const rows = Array.from({ length: 14 }, function(_value, index) {
    return { id: String(index), name: "Player " + index, dps: 20 - index, amount: 100 - index, isLocalPlayer: index === 13 };
  });
  const snapshot = sanitizeDpsSnapshot({ rows: rows, playerLimit: 10 });
  assert.equal(snapshot.rows.length, 11);
  assert.equal(snapshot.rows[0].name, "Player 0");
  assert.equal(snapshot.rows.at(-1).name, "Player 13");
  assert.ok(snapshot.rows.reduce(function(sum, row) { return sum + row.share; }, 0) < 100);
});

test("uses the selected tracker metric and keeps the local player pinned when requested", function() {
  const snapshot = sanitizeDpsSnapshot({
    metric: "hps", pinMeToTop: true, partyStat: "both", rows: [
      { name: "Healer", hps: 900, dps: 10, isLocalPlayer: true, amount: 100, healAmount: 200, combatPower: 5, gearScore: 6 },
      { name: "DPS", hps: 1200, dps: 100, amount: 500, healAmount: 50, combatPower: 7, gearScore: 8 }
    ]
  });
  assert.equal(snapshot.rows[0].name, "Healer");
  assert.equal(snapshot.metric, "hps");
  assert.equal(snapshot.partyStat, "both");
});

test("sanitizes BB-AION themes, colors and local WebP background images", function() {
  const appearance = sanitizeDpsAppearance({
    bbTheme: "crimson",
    font: "Inter",
    colors: { accent: "#ff6174", border: "rgba(255,98,117,.42)", cardBase: "red; background:url(https://evil)" },
    image: {
      dataUrl: "data:image/webp;base64,UklGRg==", fit: "cover",
      transform: "translate3d(-4%, 3%, 0) scale(1.2) rotate(4deg)", opacity: 0.6
    }
  });
  assert.equal(appearance.bbTheme, "crimson");
  assert.equal(appearance.colors.accent, "#ff6174");
  assert.equal(appearance.colors.cardBase, undefined);
  assert.equal(appearance.image.fit, "cover");
  assert.equal(appearance.image.opacity, 0.6);
  assert.equal(sanitizeDpsAppearance({ bbTheme: "unknown", image: { dataUrl: "https://evil" } }).bbTheme, "abyss");
  assert.equal(sanitizeDpsAppearance({ image: { dataUrl: "https://evil" } }).image, null);
});

test("publishes OBS appearance separately and reports a revision without polling the image", async function() {
  const origin = "http://tauri.localhost";
  const preflight = await fetch(baseUrl + "/api/dps-appearance", {
    method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" }
  });
  assert.equal(preflight.status, 204);
  const post = await fetch(baseUrl + "/api/dps-appearance", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ bbTheme: "shugo", colors: { accent: "#edca7d" }, image: { dataUrl: "data:image/webp;base64,UklGRg==" } })
  });
  assert.equal(post.status, 204);
  const state = await (await fetch(baseUrl + "/api/dps-state")).json();
  assert.ok(state.appearanceRevision > 0);
  const appearance = await (await fetch(baseUrl + "/api/dps-appearance")).json();
  assert.equal(appearance.bbTheme, "shugo");
  assert.equal(appearance.image.dataUrl, "data:image/webp;base64,UklGRg==");
});

test("returns selected profile and event times without private workspace data", async function() {
  const response = await fetch(baseUrl + "/api/state?profileId=profile-a");
  const bodyText = await response.text();
  const body = JSON.parse(bodyText);
  assert.equal(response.status, 200);
  assert.equal(body.language, "en");
  assert.equal(body.profile.name, "Azyndralin");
  assert.equal(body.profile.combatPower, 194560);
  assert.equal(body.profile.gearScore, 2887);
  assert.equal(body.profile.profileImageUrl, "https://profileimg.plaync.com/profile.png");
  assert.equal(body.events.invasion.phase, "active");
  assert.equal(body.overlay.width, 410);
  assert.equal(requestedRegion, "eu");
  for (const secret of ["PRIVATE_NOTE_SHOULD_NOT_LEAK", "PRIVATE_ENTRY_NOTE_SHOULD_NOT_LEAK", "PRIVATE_GOAL_SHOULD_NOT_LEAK", "history"]) {
    assert.equal(bodyText.includes(secret), false);
  }
  const originalImageUrl = sampleSettings.profiles[0].stats.profileImageUrl;
  sampleSettings.profiles[0].stats.profileImageUrl = "http://unsafe.example/profile.png";
  try {
    const unsafe = await (await fetch(baseUrl + "/api/state?profileId=profile-a")).json();
    assert.equal(unsafe.profile.profileImageUrl, "");
  } finally {
    sampleSettings.profiles[0].stats.profileImageUrl = originalImageUrl;
  }
});

test("uses the configured OBS profile for the stable browser URL", async function() {
  const body = await (await fetch(baseUrl + "/api/state")).json();
  assert.equal(body.profile.name, "Azyndralin");
});

test("rejects unknown profiles, disabled sources, and unsupported methods", async function() {
  assert.equal((await fetch(baseUrl + "/api/state?profileId=missing")).status, 404);
  enabled = false;
  assert.equal((await fetch(baseUrl + "/api/state?profileId=profile-a")).status, 503);
  enabled = true;
  assert.equal((await fetch(baseUrl + "/api/state", { method: "POST" })).status, 405);
});

test("answers HEAD requests without a response body", async function() {
  const response = await fetch(baseUrl + "/api/state", { method: "HEAD" });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "");
});
