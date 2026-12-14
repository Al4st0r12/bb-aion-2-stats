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

test("all eight classes have class-specific armor passives and ring skills", () => {
  assert.equal(supportedSoulBindingClasses.length, 8);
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
