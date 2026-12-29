import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const script = read("public/src/js/settingsHelp.js");
const page = read("index.html");
const DIR = "src/data/i18n/ui/";

test("every explanation, page intro and answer has its text in every language", () => {
  const tips = [...script.match(/const TIPS = \{([\s\S]*?)\};/)[1].matchAll(/: "(\w+)"/g)].map(([, name]) => name);
  const answers = [...script.match(/const ANSWERS = \[([\s\S]*?)\];/)[1].matchAll(/\["(\w+)"/g)].map(([, name]) => name);
  const pages = [...page.matchAll(/<section class="settingsSection[^"]*"[^>]*data-section="(\w+)"/g)].map(([, name]) => name)
    .filter((name) => !["help", "bbDesign"].includes(name));
  assert.ok(tips.length > 15 && answers.length === 7 && pages.length === 6);
  for (const file of readdirSync(new URL(`../${DIR}`, import.meta.url))) {
    const { help } = JSON.parse(read(DIR + file));
    for (const name of tips) assert.ok(help.tips[name], `${file} tips.${name}`);
    for (const name of pages) assert.ok(help.pages[name], `${file} pages.${name}`);
    for (const name of answers) assert.ok(help.answers[name].q && help.answers[name].a, `${file} answers.${name}`);
    assert.ok(help.goTo.includes("{name}"), file);
  }
});

test("explanations and links to settings name labels that exist", () => {
  const made = read("public/src/js/damageNumbersSettings.js") + page;
  for (const [, key] of script.matchAll(/"((?:settings|bbDesign|help)\.[\w.]+)"/g)) assert.ok(made.includes(key), key);
});

test("the question mark cannot take a switch's clicks", () => {
  // Inside a <label> a <button> before the checkbox becomes what the label
  // operates: in 2.1.3 no switch in Settings could be clicked.
  assert.doesNotMatch(script, /el\("button", "settingsHelpButton"/);
  assert.match(script, /el\("span", "settingsHelpButton"/);
});
