import assert from "node:assert/strict";
import test from "node:test";
import { isBrawlerClass, localizedClassName, resolveClassIcon, shouldUseProfileImage } from "../electron/aion2-classes.mjs";

test("Brawler class aliases resolve to the official class icon, including decorated API labels", () => {
  for (const value of ["Brawler", "Fighter", "Faustkämpfer", "권성", "拳星", "拳聖", "Brawler (Global)", "Fighter - Brawler"]) {
    assert.equal(resolveClassIcon(value), "class_icon_brawler.png", value);
    assert.equal(isBrawlerClass(value), true, value);
  }
});

test("Brawler is displayed by its class name and does not use a generic profile portrait", () => {
  assert.equal(localizedClassName("Fighter (Brawler)", "de"), "Faustkämpfer");
  assert.equal(localizedClassName("拳星", "en"), "Brawler");
  assert.equal(shouldUseProfileImage("Brawler"), false);
  assert.equal(shouldUseProfileImage("Brawler (Fighter)"), false);
  assert.equal(shouldUseProfileImage("Assassine"), true);
});

test("existing class icon aliases and unknown class fallback remain stable", () => {
  assert.equal(resolveClassIcon("Assassine"), "class_icon_assassin.png");
  assert.equal(resolveClassIcon("Jäger"), "class_icon_ranger.png");
  assert.equal(resolveClassIcon("unknown"), null);
  assert.equal(shouldUseProfileImage("unknown"), true);
});
