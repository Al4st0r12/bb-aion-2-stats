import test from "node:test";
import assert from "node:assert/strict";
import "../public/src/js/fightInsights.js";
const { groupDungeonSessions, personalMedianBenchmark, observedBossMarkers } = globalThis.BBFightInsights;

const fight = (id, patch = {}) => ({
  id, myName: "Azaerys", myServer: 1304, myCertain: true, mobCode: 42, dungeonId: 600091,
  startTimeMs: 1_000_000 + Number(id) * 100_000, durationMs: 100_000, myDamage: 10_000_000,
  totalDamage: 30_000_000, isLive: false, isTrain: false, outcome: "kill", dungeonTier: 1, ...patch
});

test("personal median compares only the same boss, tier, certain character and server", () => {
  const previous = [fight("1"), fight("2", { myDamage: 20_000_000 }), fight("3", { myDamage: 30_000_000 })];
  const current = fight("4", { myDamage: 20_000_000 });
  const result = personalMedianBenchmark(current, [...previous, fight("x", { myServer: 1305 })]);
  assert.equal(result.samples, 3);
  assert.equal(result.median, 200_000);
  assert.equal(result.dps, 200_000);
  assert.equal(result.deltaPercent, 0);
});

test("personal median needs three earlier comparable fights", () => {
  assert.equal(personalMedianBenchmark(fight("4"), [fight("1"), fight("2")]), null);
});

test("dungeon sessions group same character and tier while splitting long idle gaps", () => {
  const fights = [
    fight("1", { startTimeMs: 1_000_000 }),
    fight("2", { startTimeMs: 1_500_000, outcome: "wipe" }),
    fight("3", { startTimeMs: 4_000_000 }),
    fight("4", { startTimeMs: 1_600_000, myName: "Other" })
  ];
  const sessions = groupDungeonSessions(fights, { gapMs: 1_000_000 });
  assert.equal(sessions.length, 3);
  const azaerys = sessions.filter((session) => session.character === "Azaerys");
  assert.equal(azaerys.length, 2);
  assert.equal(azaerys[0].attempts, 2);
  assert.equal(azaerys[0].wipes, 1);
});

test("boss timeline contains only recorded stagger windows and a confirmed defeat marker", () => {
  const windows = [{ start: 5_000, end: 15_000, result: "Break" }, { start: 30_000, end: 20_000, result: "Missed" }];
  const unknown = observedBossMarkers(windows, undefined, 60_000);
  assert.equal(unknown.length, 1);
  assert.equal(unknown[0].type, "stagger");
  assert.equal(observedBossMarkers(windows, true, 60_000).at(-1).type, "defeat");
  assert.deepEqual(observedBossMarkers(windows, false, 60_000).map((marker) => marker.type), ["stagger"]);
});
