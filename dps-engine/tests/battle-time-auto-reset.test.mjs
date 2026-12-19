import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../public/src/js/battleTime.js", import.meta.url), "utf8");
const makeUi = () => {
  const classes = new Set();
  const classList = {
    add: (...names) => names.forEach((name) => classes.add(name)),
    remove: (...names) => names.forEach((name) => classes.delete(name)),
    toggle: (name, force) => force ? classes.add(name) : classes.delete(name),
    contains: (name) => classes.has(name),
  };
  const document = { body: { classList } };
  const context = {
    console, document, window: { __A2_VIEW__: "main", addEventListener() {} },
    localStorage: { getItem: () => null }, performance: { now: () => Date.now() }, setTimeout, clearTimeout,
  };
  vm.createContext(context);
  vm.runInContext(`${source}\nglobalThis.makeBattleTime = createBattleTimeUI;`, context);
  const rootEl = { classList, querySelector: () => null };
  return { create: context.makeBattleTime, rootEl, classes };
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

 test("does not clear stats before a fight has actually started", async () => {
  const { create, rootEl } = makeUi();
  let resets = 0;
  const ui = create({ rootEl, graceMs: 5, graceArmMs: 2, autoResetMs: 20, onAutoReset: () => resets++ });
  ui.setVisible(true);
  await wait(50);
  assert.equal(resets, 0);
});

test("clears a completed fight after the inactivity interval and preserves a new fight", async () => {
  const { create, rootEl } = makeUi();
  let resets = 0;
  const ui = create({ rootEl, graceMs: 5, graceArmMs: 2, idleMs: 10, autoResetMs: 35, onAutoReset: () => resets++ });
  ui.update(1000, 0);
  ui.update(1010, 1000);
  ui.update(1016, 1000);
  assert.equal(ui.getState(), "state-ended");
  await wait(20);
  ui.update(1037, 2000);
  assert.equal(ui.getState(), "state-fighting");
  await wait(70);
  assert.equal(resets, 0);
  ui.update(1110, 2000);
  assert.equal(ui.getState(), "state-idle");
  await wait(290);
  assert.equal(resets, 1);
});

test("runs the reset timer while the meter is hidden", async () => {
  const { create, rootEl } = makeUi();
  let resets = 0;
  const ui = create({ rootEl, graceMs: 4, graceArmMs: 2, idleMs: 8, autoResetMs: 20, onAutoReset: () => resets++ });
  ui.update(10, 0);
  ui.update(20, 100);
  ui.setVisible(false);
  ui.update(26, 100);
  await wait(280);
  assert.equal(resets, 1);
});
