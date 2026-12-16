import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createObsServer } from "../electron/obs-server.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let enabled = true;
let requestedRegion = "";
const sampleSettings = {
  language: "en",
  activeProfileId: "profile-b",
  obs: { enabled: true, profileId: "profile-a" },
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
  getSettings: async function() { return { ...sampleSettings, obs: { ...sampleSettings.obs, enabled: enabled } }; },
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
  assert.equal((await fetch(baseUrl + "/package.json")).status, 404);
  for (const asset of ["/assets/brand/logo.png", "/assets/aion2/class_icon_brawler.png", "/assets/aion2/shugo_festa_icon.png", "/assets/aion2/dimensional-invasion.png", "/assets/aion2/abyss-corridor-icon.svg"]) {
    assert.equal((await fetch(baseUrl + asset)).status, 200, asset);
  }
  const css = await fetch(baseUrl + "/obs.css");
  const styles = await css.text();
  assert.match(styles, /background:transparent/);
  assert.match(styles, /width:min\(var\(--overlay-width\),100%\)/);
  assert.match(styles, /height:min\(var\(--overlay-height\),100%\)/);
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
