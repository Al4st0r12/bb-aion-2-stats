import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../public/src/js/nativePvpWindow.js", import.meta.url), "utf8");

function node() {
  return {
    textContent: "",
    hidden: false,
    className: "",
    dataset: {},
    style: {},
    children: [],
    listeners: new Map(),
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    addEventListener(name, callback) { this.listeners.set(name, callback); },
  };
}

function setup(snapshot) {
  const classes = new Set();
  const panel = node();
  panel.classList = { add: (name) => classes.add(name) };
  const selectors = [
    ".bb-native-pvp-kills", ".bb-native-pvp-assists", ".bb-native-pvp-deaths",
    ".bb-native-pvp-abyss", ".bb-native-pvp-events", ".bb-native-pvp-recap",
    ".bb-native-pvp-recap-body", ".bb-native-pvp-empty", ".bb-native-pvp-close",
  ];
  const elements = new Map(selectors.map((selector) => [selector, node()]));
  panel.querySelector = (selector) => elements.get(selector) || null;
  const closeButton = elements.get(".bb-native-pvp-close");
  let intervalMs = 0;
  let closed = 0;
  const window = {
    javaBridge: {
      getNativeCombatSnapshot: async () => snapshot,
      closeToolWindow: () => { closed++; },
    },
    setInterval: (_callback, ms) => { intervalMs = ms; return 42; },
    clearInterval: () => {},
    addEventListener: () => {},
  };
  const document = {
    hidden: false,
    querySelector: (selector) => selector === ".bb-native-pvp-panel" ? panel : null,
    createElement: () => node(),
  };
  const context = vm.createContext({ window, document, console });
  vm.runInContext(source, context);
  return { window, panel, elements, classes, intervalMs: () => intervalMs, closeButton, closed: () => closed };
}

test("the standalone window renders local PvP data and closes without HTML injection", async () => {
  const setupResult = setup({
    totals: { kills: 4, assists: 2, deaths: 1 },
    kda: [
      { kind: "kill", at: 1_800_000_000_000, victim: { name: "<img src=x onerror=alert(1)>" } },
      { kind: "points", at: 1_799_999_999_900, amount: 25, week: 800, limit: 5000 },
    ],
    deathRecaps: [{ at: 1_800_000_000_000, killer: { name: "Opponent" }, damage: 1200, hits: 3, dps: 240 }],
  });
  const languageListeners = [];
  const i18n = {
    t: (_key, fallback) => fallback,
    getLanguage: () => "de",
    onChange: (listener) => languageListeners.push(listener),
  };

  setupResult.window.BBNativePvpWindow.start(i18n);
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(setupResult.panel.hidden, false);
  assert.ok(setupResult.classes.has("isStandalone"));
  assert.equal(setupResult.intervalMs(), 1500);
  assert.equal(setupResult.elements.get(".bb-native-pvp-kills").textContent, "4");
  assert.equal(setupResult.elements.get(".bb-native-pvp-assists").textContent, "2");
  assert.equal(setupResult.elements.get(".bb-native-pvp-deaths").textContent, "1");
  assert.match(setupResult.elements.get(".bb-native-pvp-abyss").textContent, /800/);
  assert.equal(setupResult.elements.get(".bb-native-pvp-events").children[0].children[1].textContent, "<img src=x onerror=alert(1)>");
  assert.equal(setupResult.elements.get(".bb-native-pvp-events").children[1].children[1].textContent, "+25 AP");
  assert.equal(setupResult.elements.get(".bb-native-pvp-recap-body").children[0].children[0].textContent, "Defeated by Opponent");
  assert.equal(setupResult.elements.get(".bb-native-pvp-recap").hidden, false);
  assert.equal(setupResult.elements.get(".bb-native-pvp-empty").hidden, true);
  assert.equal(languageListeners.length, 1);

  setupResult.closeButton.listeners.get("click")();
  assert.equal(setupResult.closed(), 1);
});

test("starting the standalone tracker twice does not create duplicate polling", async () => {
  const result = setup({ totals: {}, kda: [], deathRecaps: [] });
  const i18n = { t: (_key, fallback) => fallback, getLanguage: () => "en", onChange() {} };
  result.window.BBNativePvpWindow.start(i18n);
  result.window.BBNativePvpWindow.start(i18n);
  assert.equal(result.intervalMs(), 1500);
});
