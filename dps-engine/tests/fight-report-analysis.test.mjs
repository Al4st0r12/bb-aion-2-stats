import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../public/src/js/fightReportAnalysis.js", import.meta.url), "utf8");
const load = () => {
  const context = {};
  context.globalThis = context;
  runInNewContext(source, context);
  return context.bbFightReportAnalysis;
};

test("buff uptime unions overlapping applications and clips to fight duration", () => {
  const analysis = load();
  const rows = analysis.buffUptime([
    { on: 4, id: 10, segs: "0,5000,1,1;", up: 5000 },
    { on: 4, id: 10, segs: "3000,9000,1,1;", up: 6000 },
    { on: 8, id: 10, segs: "0,9000,1,1;", up: 9000 },
    { on: 4, id: 11, passive: true },
  ], [{ actorId: 4 }, { actorId: 8 }], 10_000);

  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [
    { actorId: 4, id: 11, uptimeMs: 10000, percent: 100 },
    { actorId: 4, id: 10, uptimeMs: 9000, percent: 90 },
    { actorId: 8, id: 10, uptimeMs: 9000, percent: 90 },
  ]);
});

test("active buffs at death use exact segments and keep passive buffs", () => {
  const analysis = load();
  const rows = analysis.activeBuffsAt([
    { on: 4, id: 10, segs: "1000,5000,1,1;" },
    { on: 4, id: 11, segs: "1000,5000,0,1;" },
    { on: 4, id: 12, passive: true },
    { on: 8, id: 13, segs: "1000,5000,1,1;" },
  ], 4, 3000);
  assert.deepEqual(JSON.parse(JSON.stringify(rows.map((row) => row.id))), [10, 12]);
});

test("damage contribution chart only uses attributed skill damage", () => {
  const analysis = load();
  const rows = analysis.damageContributions({
    totalDmg: 5000,
    skills: [{ actorId: 4, dmg: 300 }, { actorId: 4, dmg: 200 }, { actorId: 8, dmg: 500 }],
  }, [{ actorId: 4 }, { actorId: 8 }, { actorId: 12 }]);
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [
    { actorId: 4, damage: 500, sharePct: 50 },
    { actorId: 8, damage: 500, sharePct: 50 },
    { actorId: 12, damage: 0, sharePct: 0 },
  ]);
});

test("fight report labels are available in every tracker language", () => {
  for (const language of ["de", "en", "es", "fr", "ja", "ko", "pt", "ru", "tr", "zh-Hans", "zh-Hant"]) {
    const data = JSON.parse(readFileSync(new URL(`../src/data/i18n/ui/${language}.json`, import.meta.url), "utf8"));
    const details = data.details;
    for (const key of ["saveHtmlReportAnonymous", "reportDamageShare", "reportBuffUptime", "reportDeaths", "reportActiveBuffs", "reportDownTime", "reportAnonymized"]) {
      assert.equal(typeof details?.[key], "string", `${language}: missing ${key}`);
      assert.ok(details[key].length, `${language}: empty ${key}`);
    }
    assert.ok(details.reportDownTime.includes("{time}"), `${language}: missing death-duration placeholder`);
  }
});

test("history details expose named and anonymized report exports", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../public/src/js/details.js", import.meta.url), "utf8");
  assert.match(html, /detailsHtmlReportBtn/);
  assert.match(html, /detailsHtmlReportAnonBtn/);
  assert.match(js, /saveHtmlFightReport\(true, htmlReportAnonButton\)/);
  assert.match(js, /activeBuffsAt\?\.\(record\.buffs, death\.actorId, death\.tsMs\)/);
});
