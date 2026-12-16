import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const theme = readFileSync(new URL("../src/bb-theme.css", import.meta.url), "utf8");
const details = readFileSync(new URL("../public/src/js/details.js", import.meta.url), "utf8");

test("BB-AION visual system covers the meter, history, details, and settings controls", () => {
  for (const selector of [
    ".header .headerBtns .headerBtn",
    ".list .item .classIcon",
    ".meterFooter",
    ".historyPanel .historyRow",
    ".detailsPanel .detailsSkills .skillHeader",
    ".detailsPanel .dpsChartWrap",
    ".settingsPanel .settingsSection:not(.bbDesignSection) .settingsGroupBody",
    ".settingsPanel .settingsDropdownMenu",
  ]) assert.ok(theme.includes(selector), `missing BB-AION styling for ${selector}`);
});

test("fight charts read BB-AION theme colors and type from CSS without changing telemetry", () => {
  for (const property of ["--bb-chart-grid", "--bb-chart-axis", "--bb-chart-ping", "--bb-chart-lane-a", "--bb-chart-lane-b"]) {
    assert.ok(theme.includes(property), `missing ${property} theme value`);
    assert.ok(details.includes(`getPropertyValue("${property}")`), `chart does not read ${property}`);
  }
  assert.match(details, /getPropertyValue\("--hud-tech"\)/);
  assert.match(details, /actorList\.map\(\(actor\) =>/);
});
