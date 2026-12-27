import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { t } from "../electron/i18n.mjs";
import { petTranslationRows, petTranslations } from "../electron/pet-translations.mjs";

const languages = ["fr", "es", "it", "pl", "pt-BR", "ko", "ja"];
const variables = (text) => [...text.matchAll(/\{\w+\}/g)].map(String).sort().join();

test("every pet text is there in every language, with the same variables", async () => {
  const known = new Set(petTranslationRows.map((row) => row[0]));
  assert.equal(known.size, petTranslationRows.length, "no text twice");
  for (const row of petTranslationRows) {
    assert.equal(row.length, languages.length + 1, row[0]);
    for (const text of row) assert.ok(text && variables(text) === variables(row[0]), row[0] + " / " + text);
  }
  // Every text the pet windows ask for: translated here or known before.
  for (const file of ["pet-radar.js", "pet-map.js", "pet-collection.js"]) {
    const source = await readFile(new URL("../electron/" + file, import.meta.url), "utf8");
    const calls = [...source.matchAll(/\b(?:tr\(|t\(language, )([^)]*)/g)].flatMap((call) => [...call[1].matchAll(/"((?:[^"\\]|\\.)+)"/g)].map((m) => m[1]));
    assert.ok(calls.length > 5, file);
    for (const key of calls) {
      if (!/[A-ZÄÖÜa-zäöüß]{3}/.test(key)) continue;
      for (const language of languages) assert.ok(petTranslations[language][key] || t(language, key) !== t("en", key), file + " " + language + ": " + key);
    }
  }
});
