import assert from "node:assert/strict";
import test from "node:test";
import "../public/src/js/fightReportModel.js";

const R = globalThis.bbFightReport;
const skill = (actorId, name, dmg, hitTimestamps, extra = {}) => ({ actorId, code: 11000000 + actorId, name, dmg, time: hitTimestamps.length, crit: 0, back: 0, perfect: 0, hitTimestamps, ...extra });
const every = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const source = (more = {}) => ({
  durationMs: 100_000, targetId: 9, meId: 1,
  skills: [skill(1, "A", 100_000, every(0, 99_000, 1_000), { crit: 50 }), skill(2, "B", 80_000, [...every(0, 39_000, 1_000), ...every(60_000, 99_000, 1_000)])],
  healSkills: [], actors: [{ actorId: 1, damageReceived: 500 }, { actorId: 2, damageReceived: 700 }],
  deaths: [{ actorId: 2, tsMs: 40_000, revivedMs: 60_000, hits: [{ tsMs: 39_900, skill: 1301010, damage: 900, mob: 5 }] }], ...more,
});

test("players over the whole fight and over a part of it", () => {
  const m = R.build(source());
  const [a, b] = R.players(m);
  assert.deepEqual([a.id, a.damage, a.dps, Math.round(a.share), a.crit, a.deaths, a.taken], [1, 100_000, 1_000, 56, 50, 0, 500]);
  assert.deepEqual([b.id, b.deaths, b.downMs], [2, 1, 20_000]);
  assert.equal(Math.round(b.active), 100, "being dead is not being idle");
  const part = R.players(m, 40_000, 59_999);
  assert.deepEqual([part[0].id, part[0].damage, part[0].taken], [1, 20_000, null], "damage taken has no times");
  assert.equal(part.find((p) => p.id === 2).damage, 0);
});

test("standing around lowers the activity", () => {
  const m = R.build(source({ skills: [skill(1, "A", 1_000, [...every(0, 50_000, 1_000)])], deaths: [] }));
  assert.ok(Math.abs(R.players(m)[0].active - 52.5) < 0.1);
});

test("a death costs its time down at the player's damage while up", () => {
  const [death] = R.deathCosts(R.build(source()));
  assert.deepEqual([death.downMs, death.lost, death.hits.length], [20_000, 20_000, 1]);
  const open = R.deathCosts(R.build(source({ deaths: [{ actorId: 2, tsMs: 90_000 }] })))[0];
  assert.equal(open.downMs, 10_000, "down to the end");
});

test("unknown deaths stay unknown", () => {
  const m = R.build(source({ deaths: undefined }));
  assert.equal(m.deaths, null);
  assert.equal(R.players(m)[0].deaths, null);
  assert.ok(!R.findings(m, 1).some((f) => /eath/.test(f.key)));
});

test("the curve adds up to the damage, and the strongest part is found", () => {
  const m = R.build(source({ skills: [skill(1, "A", 10_000, every(0, 99_000, 1_000)), skill(1, "Burst", 90_000, every(50_000, 59_000, 1_000))], deaths: [] }));
  const sum = R.curve(m).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 100_000) < 1_500, String(sum));
  const part = R.strongest(m, 10_000);
  assert.ok(Math.abs(part.from - 50_000) <= 1_000);
});

test("findings: at most three, the costliest first, only from what is known", () => {
  const buffs = [{ on: 1, id: 7, by: 2, skill: 1, segs: "0,20000,1,1" }, { on: 2, id: 7, by: 2, skill: 1, segs: "0,50000,1,1;50000,80000,1,1" }];
  const stagger = [{ entity: 9, start: 10_000, end: 20_000, result: "missed", ended: "reset" }, { entity: 9, start: 50_000, end: 60_000, result: "break", ended: "break" }];
  const found = R.findings(R.build(source({ buffs, stagger })), 1, { deltaPercent: -20, samples: 5 });
  assert.deepEqual(found.map((f) => f.key), ["belowMedian", "buffGap", "deathsCost"]);
  assert.deepEqual([found[1].vars.percent, found[1].vars.otherPercent, found[1].vars.other], [20, 80, 2]);
  const died = { entity: 9, start: 95_000, end: 100_000, result: "missed", ended: "death" };
  assert.ok(!R.findings(R.build(source({ deaths: [], stagger: [died] })), 1).some((f) => /stagger/.test(f.key)), "a gauge the boss died with was not missed");
  const good = R.findings(R.build(source({ deaths: [], stagger: [stagger[1]] })), 1);
  assert.deepEqual(good.map((f) => [f.key, f.tone]), [["veryActive", "good"], ["staggerAll", "good"], ["noDeaths", "good"]]);
});

test("two fights: skills by name, per second and per minute", () => {
  const a = R.build(source());
  const b = R.build(source({ durationMs: 50_000, skills: [skill(1, "A", 100_000, every(0, 49_000, 1_000)), skill(1, "C", 5_000, [1_000])], deaths: [] }));
  const c = R.compareFights(a, b, 1, 1);
  assert.deepEqual([c.a.me.dps, c.b.me.dps, c.a.deaths, c.b.deaths], [1_000, 2_100, 1, 0]);
  assert.deepEqual(c.skills.map((s) => [s.name, s.diff]), [["A", -1_000], ["C", -100]]);
  assert.equal(c.skills[1].a, null);
});
