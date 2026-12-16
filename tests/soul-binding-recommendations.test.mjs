import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateSoulBindingGroup,
  getSoulBindingRecommendation,
  resolveSoulBindingClass,
  resolveSoulBindingSlot,
  soulBindingSource,
  supportedSoulBindingClasses,
  supportedSoulBindingSlots
} from "../electron/soul-binding-recommendations.mjs";

const classCases = [
  ["Gladiator", "Gladiator"],
  ["Templer", "Templar"],
  ["Assassine", "Assassin"],
  ["Jäger", "Ranger"],
  ["Zauberer", "Sorcerer"],
  ["Beschwörer", "Elementalist"],
  ["Kleriker", "Cleric"],
  ["Kantor", "Chanter"]
];

test("the eight existing classes keep their class-specific passives and ring skills", () => {
  assert.equal(supportedSoulBindingClasses.length, 9);
  for (const [german, english] of classCases) {
    const deClass = resolveSoulBindingClass(german);
    const enClass = resolveSoulBindingClass(english);
    assert.ok(deClass, german + " class should resolve");
    assert.equal(enClass?.key, deClass.key);
    assert.equal(deClass.passives.length, 2);
    assert.ok(deClass.skills20.length > 0);
    assert.ok(deClass.skills16.length > 0);

    const helmet = getSoulBindingRecommendation(german, "Helmet", 3, "de");
    assert.equal(helmet.groups.find(group => group.priority === 5)?.options[0]?.de, deClass.passives[0].de);
    assert.equal(helmet.groups.find(group => group.priority === 6)?.options[0]?.de, deClass.passives[1].de);
    assert.equal(helmet.groups.find(group => group.priority === 1)?.relation, "all", "helmet priority one requires both listed stats");
    const armorDetails = {
      subStats: ["Wucht", "Angriffskraft +", "Präzision", "Kritischer Treffer", "Angriffskraft"].map(name => ({ name })),
      subSkills: deClass.passives.map(passive => ({ name: passive.de }))
    };
    assert.ok(helmet.groups.every(group => evaluateSoulBindingGroup(group, armorDetails).state === "found"));
    const ring = getSoulBindingRecommendation(german, "Ring1", 13, "de");
    assert.deepEqual(ring.groups.find(group => group.kind === "skills" && group.targetLevel === 20)?.options.map(skill => skill.de), deClass.skills20.map(skill => skill.de));
    assert.deepEqual(ring.groups.find(group => group.kind === "skills" && group.targetLevel === 16)?.options.map(skill => skill.de), deClass.skills16.map(skill => skill.de));
  }
});

test("Brawler resolves every official alias and uses its dated player-data source", () => {
  for (const alias of ["Brawler", "Fighter", "Faustkämpfer", "권성", "拳星", "拳聖"]) {
    const guide = resolveSoulBindingClass(alias);
    assert.equal(guide?.key, "brawler", alias + " should resolve to Brawler");
    assert.equal(guide?.de, "Faustkämpfer");
    assert.equal(guide?.en, "Brawler");
    assert.equal(guide?.source?.updatedAt, "2026-12-16");
    assert.equal(guide?.source?.sampleSize, 652);
  }
});

test("Brawler PvE priorities cover the published Global equipment slots", () => {
  const expected = [
    ["MainHand", 1, ["might", "combatSpeed", "damageBoost", "precision", "weaponDamageBoost", "multiHit"], []],
    ["SubHand", 2, ["might", "combatSpeed", "damageBoost", "precision", "weaponDamageBoost", "multiHit"], []],
    ["Helmet", 3, ["doubleChance", "attackIncrease", "attack", "endurance"], ["Dominance", "Rampage Boost", "Impact Hit"]],
    ["Shoulder", 4, ["critDamageBoost", "attack", "doubleChance", "accuracy", "critical"], ["Dominance", "Rampage Boost", "Impact Hit", "Massive Rage"]],
    ["Torso", 5, ["damageBoost", "attack", "perfection", "accuracy", "critical"], ["Dominance", "Rampage Boost", "Impact Hit", "Massive Rage"]],
    ["Gloves", 7, ["combatSpeed", "perfection", "attack", "critical"], ["Dominance", "Rampage Boost", "Impact Hit", "Massive Rage"]],
    ["Pants", 6, ["damageTolerance", "attackIncrease", "perfection", "attack"], ["Dominance", "Rampage Boost", "Impact Hit"]],
    ["Boots", 8, ["moveSpeed", "perfection", "attack", "defenseIncrease"], ["Dominance", "Rampage Boost", "Impact Hit"]],
    ["Cape", 19, ["doubleChance", "attackIncrease", "attack", "accuracy"], ["Dominance", "Rampage Boost", "Impact Hit"]],
    ["Necklace", 10, ["attack", "accuracy", "might", "combatSpeed", "precision", "critical"], ["Dominance", "Rampage Boost", "Impact Hit", "Massive Rage"]],
    ["Earring1", 11, ["attack", "accuracy", "critical", "might", "moveSpeed", "precision"], ["Dominance", "Rampage Boost", "Massive Rage", "Impact Hit"]],
    ["Ring1", 13, ["attack", "might", "precision", "accuracy"], ["Rampage", "Roundhouse", "Flurry", "Chain Fist"]],
    ["Bracelet1", 15, ["destruction", "wisdom", "illusion", "freedom", "justice", "death"], []]
  ];
  for (const [slotName, position, statKeys, skillNames] of expected) {
    const guide = getSoulBindingRecommendation("Faustkämpfer", slotName, position, "de");
    assert.equal(guide.classGuide?.key, "brawler", slotName + " should keep Brawler class context");
    assert.deepEqual(guide.groups.filter(group => group.kind === "stats").map(group => group.options[0]?.key), statKeys, slotName + " stat priorities");
    assert.deepEqual(guide.groups.filter(group => group.kind === "skillLine").map(group => group.options[0]?.en), skillNames, slotName + " skill lines");
    assert.ok(guide.groups.every(group => Number.isInteger(group.priority)), slotName + " priorities should be ordered");
    assert.ok(guide.groups.every(group => group.options.every(option => option.shareLabel)), slotName + " entries should retain sample frequency");
  }
  assert.equal(getSoulBindingRecommendation("Brawler", "Belt", 17).slot?.rollable, false);
  assert.equal(getSoulBindingRecommendation("Brawler", "Amulet", 22).slot?.rollable, false);
});

test("Brawler stats, skill lines, and reported maximums are matched on their correct item data", () => {
  const helmet = getSoulBindingRecommendation("Brawler", "Helmet", 3, "de");
  const endurance = helmet.groups.find(group => group.options[0]?.key === "endurance");
  const dominance = helmet.groups.find(group => group.kind === "skillLine" && group.options[0]?.en === "Dominance");
  assert.equal(endurance.options[0].maxValue, 3.26);
  assert.equal(endurance.options[0].shareLabel, "32%");
  assert.equal(evaluateSoulBindingGroup(endurance, { subStats: [{ name: "Endurance", value: "3.26" }] }).state, "found");
  assert.equal(evaluateSoulBindingGroup(dominance, { subSkills: [{ name: "+1 Dominance", value: "1" }] }).state, "found");

  const ring = getSoulBindingRecommendation("Brawler", "Ring", 13, "en");
  const rampage = ring.groups.find(group => group.kind === "skillLine" && group.options[0]?.en === "Rampage");
  assert.equal(evaluateSoulBindingGroup(rampage, { subSkills: [{ name: "Rampage +1", value: "1" }] }).state, "found");
});

test("source and every covered equipment slot are explicit", () => {
  assert.equal(soulBindingSource.updatedAt, "2026-12-07");
  assert.deepEqual([...supportedSoulBindingSlots].sort(), ["boots", "bracelet", "chest", "cloak", "earring", "gloves", "guard", "helmet", "leg", "necklace", "ring", "shoulder", "weapon"].sort());
  for (const [name, position, expected] of [
    ["MainHand", 1, "weapon"], ["SubHand", 2, "guard"], ["Helmet", 3, "helmet"],
    ["Shoulder", 4, "shoulder"], ["Torso", 5, "chest"], ["Pants", 6, "leg"],
    ["Gloves", 7, "gloves"], ["Boots", 8, "boots"], ["Necklace", 10, "necklace"],
    ["Earring1", 11, "earring"], ["Earring2", 12, "earring"], ["Ring1", 13, "ring"],
    ["Ring2", 14, "ring"], ["Bracelet1", 15, "bracelet"], ["Bracelet2", 16, "bracelet"],
    ["Cape", 19, "cloak"]
  ]) {
    assert.equal(resolveSoulBindingSlot(name, position)?.id, expected, name + " should map to " + expected);
  }
  assert.equal(resolveSoulBindingSlot("Belt", 17)?.rollable, false, "belt is fixed, not rerollable");
  assert.equal(resolveSoulBindingSlot("Amulet", 22)?.rollable, false, "amulet is fixed, not rerollable");
  assert.equal(resolveSoulBindingSlot("Arcana1", 41), null, "slots absent from the source must stay unclassified");
  assert.equal(resolveSoulBindingClass("Unknown class"), null, "unknown classes must not fall through to another class");
});

test("profile soul-binding lines are matched against the detected Assassin slot priorities", () => {
  const helmet = getSoulBindingRecommendation("Assassine", "Helmet", 3, "de");
  const details = { subStats: [
    { name: "Wucht", value: "1" },
    { name: "Angriffskraft +", value: "1" },
    { name: "Angriffskraft", value: "20" },
    { name: "Präzision", value: "12" },
    { name: "Kritischer Treffer", value: "9" }
  ], subSkills: [
    { name: "Rückseitenangriff", value: "1" },
    { name: "Sturmhaltung", value: "1" }
  ] };
  assert.ok(helmet.groups.every(group => evaluateSoulBindingGroup(group, details).state === "found"));

  const ring = getSoulBindingRecommendation("Assassin", "Ring", 13, "en");
  const ringDetails = { subSkills: [
    { name: "Quick Slice", value: "1" },
    { name: "Ambush", value: "1" }
  ], subStats: [] };
  assert.equal(evaluateSoulBindingGroup(ring.groups.find(group => group.targetLevel === 20), ringDetails).state, "found");
  assert.equal(evaluateSoulBindingGroup(ring.groups.find(group => group.targetLevel === 16), ringDetails).state, "found");
  assert.equal(evaluateSoulBindingGroup(ring.groups.find(group => group.kind === "stats"), ringDetails).state, "unknown");
});

test("paired slot priorities require both values and report partial matches", () => {
  const boots = getSoulBindingRecommendation("Assassine", "Boots", 8, "de");
  const priorityOne = boots.groups.find(group => group.priority === 1);
  assert.deepEqual(priorityOne.options.map(option => option.key), ["moveSpeed", "perfection"]);
  assert.equal(evaluateSoulBindingGroup(priorityOne, { subStats: [{ name: "Bewegungstempo" }] }).state, "partial");
  assert.equal(evaluateSoulBindingGroup(priorityOne, { subStats: [{ name: "Bewegungstempo" }, { name: "Perfektion" }] }).state, "found");
  assert.equal(evaluateSoulBindingGroup(priorityOne, { subStats: [{ name: "Angriffskraft" }] }).state, "missing");
});
