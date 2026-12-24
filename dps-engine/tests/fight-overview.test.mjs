import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../public/src/js/fightOverview.js", import.meta.url), "utf8");
const load = () => {
  const context = {};
  context.globalThis = context;
  runInNewContext(source, context);
  return context.bbFightOverview.summarizeFight;
};

test("fight overview summarizes group rates and ordered death events", () => {
  const summarize = load();
  const result = summarize({
    details: {
      battleTimeMs: 120_000,
      totalDmg: 1_200_000,
      healSkills: [{ dmg: 180_000 }, { dmg: 60_000 }],
      deaths: [
        { actorId: 7, tsMs: 50_000, revivedMs: 80_000 },
        { actorId: 9, tsMs: 20_000, revivedMs: null },
      ],
    },
    actors: [{ damageReceived: 90_000 }, { damageReceived: 30_000 }],
  });
  assert.equal(result.groupDps, 10_000);
  assert.equal(result.partyHps, 2_000);
  assert.equal(result.damageTaken, 120_000);
  assert.equal(result.damageTakenDps, 1_000);
  assert.equal(result.deathCount, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(result.deaths)), [
    { actorId: 9, tsMs: 20_000, revivedMs: null },
    { actorId: 7, tsMs: 50_000, revivedMs: 80_000 },
  ]);
});

test("missing rates and death timestamps remain unknown", () => {
  const result = load()({ details: { deaths: null }, actors: [{ nickname: "Old record" }] });
  assert.equal(result.durationMs, null);
  assert.equal(result.groupDps, null);
  assert.equal(result.partyHps, null);
  assert.equal(result.damageTaken, null);
  assert.equal(result.damageTakenDps, null);
  assert.equal(result.deathCount, null);
});

test("observed boss damage may raise the group damage estimate", () => {
  const result = load()({
    details: { battleTimeMs: 60_000, totalDmg: 500_000 },
    actors: [{ damageReceived: 0 }],
    observedDamage: 900_000,
  });
  assert.equal(result.groupDamage, 900_000);
  assert.equal(result.groupDps, 15_000);
});

test("the fight summary and buff hint are translated in every tracker language", () => {
  for (const language of ["de", "en", "es", "fr", "ja", "ko", "pt", "ru", "tr", "zh-Hans", "zh-Hant"]) {
    const data = JSON.parse(readFileSync(new URL(`../src/data/i18n/ui/${language}.json`, import.meta.url), "utf8"));
    const copy = data.details?.encounter;
    assert.ok(copy?.title, `${language}: missing summary title`);
    assert.ok(copy?.groupDpsTip, `${language}: missing group DPS explanation`);
    assert.ok(copy?.takenDpsTip, `${language}: missing received DPS explanation`);
    assert.ok(copy?.buffHint, `${language}: missing buff navigation hint`);
    assert.ok(copy?.downTime?.includes("{time}"), `${language}: missing down-time placeholder`);
  }
});

test("the encounter summary and boss timeline share a readable full-width dock", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const dockStart = html.indexOf('<section class="detailsEncounterDock"');
  const nextSection = html.indexOf('<div class="detailsSection skillsSection', dockStart);
  assert.ok(dockStart >= 0 && nextSection > dockStart, "encounter dock should wrap the summary before skills");
  const dock = html.slice(dockStart, nextSection);
  assert.ok(dock.includes('class="detailsEncounterSummary"'));
  assert.ok(dock.includes('class="detailsPhaseTimeline"'));
  assert.match(styles, /\.detailsBody\s*>\s*\.detailsEncounterDock\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s);
  assert.match(styles, /grid-template-columns:\s*minmax\(0,\s*1\.8fr\)\s+minmax\(240px,\s*1fr\)/);
});
