import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanHistory, packHistory, thinHistory } from "../electron/history.mjs";

const DAY = 86_400_000;
const now = new Date(2026, 11, 27, 18).getTime();
const item = (id, enchantLevel = 0) => ({ id, slotPos: 1, slotPosName: "Hauptwaffe", name: "Stab " + id, grade: "Unique", enchantLevel, exceedLevel: 0, itemLevel: 100, iconUrl: "" });
const snap = (at, combatPower, equipment) => ({ at, combatPower, gearScore: 10, equipmentAvailable: Boolean(equipment), equipment: equipment || null });

test("the packed form reads back exactly, and equal items are written once", () => {
  const history = cleanHistory(Array.from({ length: 200 }, (_, i) => snap(i * 1_000, i, i % 7 ? [item("a", i % 3), item("b")] : null)));
  const packed = JSON.parse(JSON.stringify(packHistory(history)));
  assert.equal(packed.items.length, 4);
  assert.deepEqual(cleanHistory(packed), history);
  assert.ok(JSON.stringify(packed).length * 10 < JSON.stringify(history).length);
  assert.deepEqual(cleanHistory(packHistory([])), []);
});

test("damaged entries are left out, unknown forms are an empty history", () => {
  assert.deepEqual(cleanHistory({ format: 2, items: [], snapshots: [null, ["x"], [5, 1, 2, [9]]] }), [{ at: 5, combatPower: 1, gearScore: 2, equipmentAvailable: true, equipment: [] }]);
  for (const odd of [null, undefined, "x", { format: 9 }]) assert.deepEqual(cleanHistory(odd), []);
});

test("the last 30 days stay complete, however many entries they have", () => {
  const history = Array.from({ length: 900 }, (_, i) => snap(now - (900 - i) * 40 * 60_000, i));
  assert.equal(thinHistory(history, now).length, 900);
});

test("older days keep their last value, the first entry and every change of equipment", () => {
  const start = new Date(2026, 8, 1, 8).getTime();
  const history = [];
  for (let day = 0; day < 40; day += 1) for (let hour = 0; hour < 10; hour += 1) history.push(snap(start + day * DAY + hour * 3_600_000, day * 100 + hour, [item("a", day === 5 && hour >= 4 ? 1 : day > 5 ? 1 : 0)]));
  const kept = thinHistory(history, now);
  assert.equal(kept.length, 42);
  assert.equal(kept[0], history[0]);
  assert.equal(kept.at(-1), history.at(-1));
  assert.ok(kept.some((s) => s.combatPower === 504), "the change itself");
  for (let day = 0; day < 40; day += 1) assert.ok(kept.some((s) => s.combatPower === day * 100 + 9), "day " + day);
  assert.deepEqual(thinHistory(kept, now), kept, "stable when run again");
});

test("years of entries stay within the limit without losing the start", () => {
  const history = Array.from({ length: 4_000 }, (_, i) => snap(now - (4_000 - i) * DAY, i));
  const kept = thinHistory(history, now);
  assert.ok(kept.length <= 3_000 && kept.length > 1_500);
  assert.equal(kept[0], history[0]);
  assert.equal(kept.at(-1), history.at(-1));
});
