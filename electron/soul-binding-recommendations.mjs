const STAT_DEFINITIONS = {
  combatSpeed: { de: "Kampftempo", en: "Combat Speed", aliases: ["Kampftempo", "Combat Speed"] },
  weaponDamageBoost: { de: "Verstärkung (Waffenschaden)", en: "Weapon Damage Boost", aliases: ["Verstärkung (Waffenschaden)", "Weapon Damage Boost"] },
  damageBoost: { de: "Schadensverstärkung", en: "Damage Boost", aliases: ["Schadensverstärkung", "Damage Boost", "PvE Damage Boost", "Schadensverstärkung (PvE)"] },
  might: { de: "Macht", en: "Might", aliases: ["Macht", "Might"] },
  attack: { de: "Angriffskraft", en: "Attack", aliases: ["Angriffskraft", "Attack"] },
  multiHit: { de: "Mehrfachtreffer", en: "Multi-hit Chance", aliases: ["Mehrfachtreffer", "Mehrfachtrefferchance", "Multi-hit Chance"] },
  precision: { de: "Präzision (Attribut)", en: "Precision", aliases: ["Präzision (Attribut)", "Attribut Präzision", "Precision"] },
  accuracy: { de: "Präzision", en: "Accuracy", aliases: ["Präzision", "Accuracy", "Accuracy Bonus", "Präzision (PvE)", "PvE Accuracy", "PvE Präzision"] },
  critical: { de: "Kritischer Treffer", en: "Critical Hit", aliases: ["Kritischer Treffer", "Critical Hit"] },
  doubleChance: { de: "Wucht", en: "Double Chance", aliases: ["Wucht", "Wuchtchance", "Double Chance"] },
  attackIncrease: { de: "Angriffskraft +", en: "Attack Increase", aliases: ["Angriffskraft +", "Angriffskraft Plus", "Attack Increase"] },
  critDamageBoost: { de: "Krit.-Schadensverstärkung", en: "Critical Damage Boost", aliases: ["Krit.-Schadensverstärkung", "Kritische Schadensverstärkung", "Critical Damage Boost", "Crit Damage Boost"] },
  perfection: { de: "Perfektion", en: "Perfect Chance", aliases: ["Perfektion", "Perfect Chance"] },
  moveSpeed: { de: "Bewegungstempo", en: "Move Speed", aliases: ["Bewegungstempo", "Move Speed"] },
  intelligence: { de: "Intelligence", en: "Intelligence", aliases: ["Intelligence", "Intelligenz"] },
  endurance: { de: "Endurance", en: "Endurance", aliases: ["Endurance", "Ausdauer"] },
  damageTolerance: { de: "Damage Tolerance", en: "Damage Tolerance", aliases: ["Damage Tolerance", "Schadensresistenz"] },
  defenseIncrease: { de: "Defense increase", en: "Defense increase", aliases: ["Defense increase", "Defense Increase", "Verteidigungserhöhung", "Verteidigung +"] },
  freedom: { de: "Freedom [Vaizel]", en: "Freedom [Vaizel]", aliases: ["Freedom [Vaizel]", "Freedom"] },
  wisdom: { de: "Weisheit [Lumiel]", en: "Wisdom [Lumiel]", aliases: ["Weisheit [Lumiel]", "Weisheit", "Wisdom [Lumiel]", "Wisdom"] },
  illusion: { de: "Illusion [Kaisinel]", en: "Illusion [Kaisinel]", aliases: ["Illusion [Kaisinel]", "Illusion"] },
  destruction: { de: "Zerstörung [Zikel]", en: "Destruction [Zikel]", aliases: ["Zerstörung [Zikel]", "Zerstörung", "Destruction [Zikel]", "Destruction"] },
  justice: { de: "Gerechtigkeit [Nezekan]", en: "Justice [Nezekan]", aliases: ["Gerechtigkeit [Nezekan]", "Gerechtigkeit", "Justice [Nezekan]", "Justice"] },
  death: { de: "Tod [Triniel]", en: "Death [Triniel]", aliases: ["Tod [Triniel]", "Tod", "Death [Triniel]", "Death"] }
};

const CLASSES = {
  gladiator: {
    de: "Gladiator", en: "Gladiator", aliases: ["Gladiator"],
    passives: [{ de: "Erfahrener Konterangriff", en: "Experienced Counterstrike" }, { de: "Tödliche Eruption", en: "Murderous Burst" }],
    skills20: [{ de: "Abwärtsschlag", en: "Overhead Slam", rank: 1 }, { de: "Zerreißender Schlag", en: "Rending Blow", rank: 2 }, { de: "Verheerender Schlag", en: "Ruinous Blow", rank: 3 }],
    skills16: [{ de: "Spottklinge", en: "Mocking Blade" }, { de: "Klingenraserei", en: "Sword Aura Rampage" }]
  },
  templar: {
    de: "Templer", en: "Templar", aliases: ["Templer", "Templar"],
    passives: [{ de: "Kampfrausch", en: "Fury" }, { de: "Gebrüll der Verachtung", en: "Insulting Roar" }],
    skills20: [{ de: "Brutaler Schlag", en: "Vicious Strike" }, { de: "Urteil", en: "Judgment" }, { de: "Vernichtung", en: "Annihilate" }, { de: "Bestrafung", en: "Punishment" }],
    skills16: [{ de: "Tobende Hiebe", en: "Pummel" }, { de: "Lichtraserei", en: "Flash Rampage" }, { de: "Behütender Schlag", en: "Warding Strike" }]
  },
  assassin: {
    de: "Assassine", en: "Assassin", aliases: ["Assassine", "Assassin"],
    passives: [{ de: "Rückseitenangriff", en: "Rear Smite" }, { de: "Sturmhaltung", en: "Assault Stance" }],
    skills20: [{ de: "Schneller Schnitt", en: "Quick Slice", rank: 1 }, { de: "Gebrüll der Bestie", en: "Savage Roar", rank: 2 }, { de: "Herzstoß", en: "Heart Gore", rank: 3 }, { de: "Glyphenexplosion", en: "Insignia Explosion", rank: 4 }],
    skills16: [{ de: "Hinterhalt", en: "Ambush" }, { de: "Sturmwirbel", en: "Storm Rampage" }]
  },
  ranger: {
    de: "Jäger", en: "Ranger", aliases: ["Jäger", "Jaeger", "Ranger", "Archer"],
    passives: [{ de: "Fokussiertes Auge", en: "Focused Eye" }, { de: "Entschlossenheit des Jägers", en: "Hunter's Resolve" }],
    skills20: [{ de: "Zielpfeil", en: "Deadshot", rank: 1 }, { de: "Orkanpfeil", en: "Gale Arrow", rank: 2 }, { de: "Bohrpfeil", en: "Drill Dart", rank: 3 }, { de: "Scharfschuss", en: "Snipe", rank: 4 }],
    skills16: [{ de: "Schnellschuss", en: "Tempest Shot" }, { de: "Pfeilhagel", en: "Arrow Scattershot" }, { de: "Sprengpfeil", en: "Burst Arrow" }]
  },
  sorcerer: {
    de: "Zauberer", en: "Sorcerer", aliases: ["Zauberer", "Sorcerer"],
    passives: [{ de: "Robe der Flamme", en: "Robe of Flame" }, { de: "Robe der Erde", en: "Robe of Earth" }],
    skills20: [{ de: "Andacht der Konzentration", en: "Wish of Concentration", rank: 3 }, { de: "Höllenflamme", en: "Hellfire", rank: 4 }, { de: "Bitterkalter Wind", en: "Bittercold Wind", rank: 5 }, { de: "Flammenschlag", en: "Firestorm", rank: 6 }],
    skills16: [{ de: "Flammenpfeil", en: "Flame Arrow", rank: 1 }, { de: "Flammenexplosion", en: "Blaze", rank: 2 }, { de: "Flammenfeuer", en: "Flame Scattershot" }, { de: "Winterbann", en: "Winter's Shackles" }]
  },
  elementalist: {
    de: "Beschwörer", en: "Elementalist", aliases: ["Beschwörer", "Beschwoerer", "Elementarmagier", "Elementalist", "Summoner"],
    passives: [{ de: "Geisterschlag", en: "Spirit Strike" }, { de: "Mentale Konzentration", en: "Mental Focus" }],
    skills20: [{ de: "Elementarfusion", en: "Elemental Fusion", rank: 1 }, { de: "Beschwörung: Feuergeist", en: "Summon: Fire Spirit", rank: 2 }, { de: "Einäscherung", en: "Combustion", rank: 3 }, { de: "Koordinationsangriff: Fluch", en: "Jointstrike: Curse" }],
    skills16: [{ de: "Kälteschock", en: "Cold Shock" }, { de: "Beschwörung: Wassergeist", en: "Summon: Water Spirit" }, { de: "Schnellfeuer", en: "Rapid Scattershot" }, { de: "Beschwörung: Erdgeist", en: "Summon: Earth Spirit" }]
  },
  cleric: {
    de: "Kleriker", en: "Cleric", aliases: ["Kleriker", "Cleric"],
    passives: [{ de: "Segen des Gebieters", en: "Empyrean Lord's Grace" }, { de: "Segen der Erde", en: "Earth's Grace" }],
    skills20: [{ de: "Glanz der Genesung", en: "Radiant Recovery", rank: 1 }, { de: "Verdammnis", en: "Condemnation", rank: 2 }, { de: "Blitz des Urteils", en: "Judgment Thunder", rank: 3 }, { de: "Licht der Heilung", en: "Healing Light", rank: 3 }],
    skills16: [{ de: "Heilige Aura", en: "Divine Aura" }, { de: "Blitzfeuer", en: "Lightning Strike Scattershot" }, { de: "Licht der Regeneration", en: "Light of Regeneration" }, { de: "Donnerschlag", en: "Bolt" }]
  },
  chanter: {
    de: "Kantor", en: "Chanter", aliases: ["Kantor", "Chanter"],
    passives: [{ de: "Angriffsvorbereitung", en: "Attack Preparation" }, { de: "Gelübde des Windes", en: "Wind's Promise" }],
    skills20: [{ de: "Finsterbruch", en: "Dark Crush", rank: 1 }, { de: "Wirbelschlag", en: "Spinning Strike", rank: 2 }, { de: "Zauber der Genesung", en: "Recuperation", rank: 3 }, { de: "Zerschmetterungsschlag", en: "Onslaught", rank: 4 }],
    skills16: [{ de: "Gleißschlag", en: "Incandescent Blow" }, { de: "Sturmschlag", en: "Rushing Smash" }, { de: "Sturmraserei", en: "Gust Rampage" }]
  },
  brawler: {
    de: "Faustkämpfer", en: "Brawler", aliases: ["Faustkämpfer", "Brawler", "Fighter", "권성", "拳星", "拳聖"],
    passives: [], skills20: [], skills16: [],
    source: Object.freeze({
      url: "https://aion2.gamerstogether.cz/en/soul-bind/brawler/",
      updatedAt: "2026-12-16",
      scope: "PvE",
      sampleSize: 652,
      label: "GamersTogether"
    })
  }
};

const SLOT_RULES = [
  { id: "weapon", slots: ["mainhand", "weapon", "waffe", "hauptwaffe"], positions: [1], de: "Waffe", en: "Weapon", groups: [statGroup(1, ["combatSpeed"]), statGroup(2, ["weaponDamageBoost"]), statGroup(3, ["damageBoost"]), statGroup(4, ["might"]), statGroup(5, ["attack"]), statGroup(6, ["multiHit", "precision", "accuracy", "critical"])] },
  { id: "guard", slots: ["subhand", "guard", "schuetzer", "schutzer", "offhand", "schutzhand"], positions: [2], de: "Schützer", en: "Guard", groups: [statGroup(1, ["combatSpeed"]), statGroup(2, ["weaponDamageBoost"]), statGroup(3, ["damageBoost"]), statGroup(4, ["might"]), statGroup(5, ["attack"]), statGroup(6, ["multiHit", "precision", "accuracy", "critical"])] },
  { id: "helmet", slots: ["helmet", "helm", "head"], positions: [3], de: "Helm", en: "Helm", groups: [statGroup(1, ["doubleChance", "attackIncrease"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] },
  { id: "shoulder", slots: ["shoulder", "shoulderplates", "schulter", "schulterplatten"], positions: [4], de: "Schulterplatten", en: "Shoulder", groups: [statGroup(1, ["doubleChance", "critDamageBoost"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] },
  { id: "chest", slots: ["torso", "chest", "oberteil", "brust"], positions: [5], de: "Oberteil", en: "Chest", groups: [statGroup(1, ["damageBoost", "perfection"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] },
  { id: "leg", slots: ["pants", "leg", "hose", "beine"], positions: [6], de: "Hose", en: "Leg", groups: [statGroup(1, ["attackIncrease", "perfection"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] },
  { id: "gloves", slots: ["gloves", "glove", "handschuhe"], positions: [7], de: "Handschuhe", en: "Glove", groups: [statGroup(1, ["combatSpeed", "perfection"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] },
  { id: "boots", slots: ["boots", "boot", "stiefel"], positions: [8], de: "Stiefel", en: "Boots", groups: [statGroup(1, ["moveSpeed", "perfection"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] },
  { id: "earring", slots: ["earring", "earring1", "earring2", "ohrring", "ohrring1", "ohrring2"], positions: [11, 12], de: "Ohrring", en: "Earring", groups: [statGroup(1, ["moveSpeed", "might"], "all"), statGroup(2, ["accuracy", "precision"]), statGroup(3, ["critical", "precision"]), statGroup(4, ["attack"])] },
  { id: "necklace", slots: ["necklace", "halskette"], positions: [10], de: "Halskette", en: "Necklace", groups: [statGroup(1, ["combatSpeed", "might"], "all"), statGroup(2, ["accuracy", "precision"]), statGroup(3, ["critical", "precision"]), statGroup(4, ["attack"])] },
  { id: "ring", slots: ["ring", "ring1", "ring2"], positions: [13, 14], de: "Ring", en: "Ring", groups: [skillGroup(1, 20), skillGroup(2, 16), statGroup(3, ["might"])] },
  { id: "bracelet", slots: ["bracelet", "bracelet1", "bracelet2", "armband", "armband1", "armband2"], positions: [15, 16], de: "Armband", en: "Bracelet", groups: [statGroup(1, ["wisdom"]), statGroup(2, ["illusion"]), statGroup(3, ["destruction"]), statGroup(4, ["justice"]), statGroup(5, ["death"])] },
  { id: "cloak", slots: ["cape", "cloak", "umhang"], positions: [19], de: "Umhang", en: "Cloak", groups: [statGroup(1, ["doubleChance", "attackIncrease"], "all"), statGroup(2, ["accuracy"]), statGroup(3, ["critical"]), statGroup(4, ["attack"]), passiveGroup(5, 0), passiveGroup(6, 1)] }
];

const NON_ROLLABLE_SLOTS = new Map([
  ["belt", { id: "belt", de: "Gürtel", en: "Belt", rollable: false }],
  ["guertel", { id: "belt", de: "Gürtel", en: "Belt", rollable: false }],
  ["amulet", { id: "amulet", de: "Amulett", en: "Amulet", rollable: false }]
]);

function statGroup(priority, options, relation = "any") {
  return { priority, kind: "stats", options, relation };
}
function passiveGroup(priority, passiveIndex) {
  return { priority, kind: "passive", passiveIndex };
}
function skillGroup(priority, targetLevel) {
  return { priority, kind: "skills", targetLevel, relation: "any" };
}
function brawlerStatGroup(priority, key, maxValue, shareLabel) {
  return { priority, kind: "stats", options: [{ key, maxValue, shareLabel }], relation: "any" };
}
function brawlerSkillGroup(priority, name, shareLabel) {
  return { priority, kind: "skillLine", options: [{ de: name, en: name, aliases: ["+1 " + name, name + " +1"], shareLabel }], relation: "any" };
}

const BRAWLER_SLOT_GROUPS = Object.freeze({
  weapon: [
    brawlerStatGroup(1, "might", 32, "100%"), brawlerStatGroup(2, "combatSpeed", 12.98, "100%"),
    brawlerStatGroup(3, "damageBoost", 7.3, "99%"), brawlerStatGroup(4, "precision", 32, "94%"),
    brawlerStatGroup(5, "weaponDamageBoost", 9.64, "79%"), brawlerStatGroup(6, "multiHit", 9.64, "69%")
  ],
  guard: [
    brawlerStatGroup(1, "might", 32, "100%"), brawlerStatGroup(2, "combatSpeed", 12.98, "100%"),
    brawlerStatGroup(3, "damageBoost", 7.3, "99%"), brawlerStatGroup(4, "precision", 32, "93%"),
    brawlerStatGroup(5, "weaponDamageBoost", 9.64, "78%"), brawlerStatGroup(6, "multiHit", 9.64, "69%")
  ],
  helmet: [
    brawlerStatGroup(1, "doubleChance", 2.2, "99%"), brawlerStatGroup(2, "attackIncrease", 2.2, "99%"),
    brawlerStatGroup(3, "attack", 29, "89%"), brawlerStatGroup(4, "endurance", 3.26, "32%"),
    brawlerSkillGroup(5, "Dominance", "61%"), brawlerSkillGroup(6, "Rampage Boost", "61%"), brawlerSkillGroup(7, "Impact Hit", "41%")
  ],
  shoulder: [
    brawlerStatGroup(1, "critDamageBoost", 12.84, "100%"), brawlerStatGroup(2, "attack", 24, "91%"),
    brawlerStatGroup(3, "doubleChance", 1.77, "≈90%"), brawlerStatGroup(4, "accuracy", 43, "38%"),
    brawlerStatGroup(5, "critical", 33, "34%"), brawlerSkillGroup(6, "Dominance", "63%"),
    brawlerSkillGroup(7, "Rampage Boost", "62%"), brawlerSkillGroup(8, "Impact Hit", "48%"), brawlerSkillGroup(9, "Massive Rage", "29%")
  ],
  chest: [
    brawlerStatGroup(1, "damageBoost", 6.58, "100%"), brawlerStatGroup(2, "attack", 33, "92%"),
    brawlerStatGroup(3, "perfection", 5.81, "≈87%"), brawlerStatGroup(4, "accuracy", 61, "42%"),
    brawlerStatGroup(5, "critical", 47, "36%"), brawlerSkillGroup(6, "Dominance", "62%"),
    brawlerSkillGroup(7, "Rampage Boost", "61%"), brawlerSkillGroup(8, "Impact Hit", "44%"), brawlerSkillGroup(9, "Massive Rage", "27%")
  ],
  gloves: [
    brawlerStatGroup(1, "combatSpeed", 7.25, "100%"), brawlerStatGroup(2, "perfection", 3.42, "96%"),
    brawlerStatGroup(3, "attack", 22, "88%"), brawlerStatGroup(4, "critical", 30, "32%"),
    brawlerSkillGroup(5, "Dominance", "62%"), brawlerSkillGroup(6, "Rampage Boost", "62%"),
    brawlerSkillGroup(7, "Impact Hit", "44%"), brawlerSkillGroup(8, "Massive Rage", "25%")
  ],
  leg: [
    brawlerStatGroup(1, "damageTolerance", 11.56, "99%"), brawlerStatGroup(2, "attackIncrease", 2.4, "99%"),
    brawlerStatGroup(3, "perfection", 5.33, "95%"), brawlerStatGroup(4, "attack", 31, "80%"),
    brawlerSkillGroup(5, "Dominance", "58%"), brawlerSkillGroup(6, "Rampage Boost", "56%"), brawlerSkillGroup(7, "Impact Hit", "30%")
  ],
  boots: [
    brawlerStatGroup(1, "moveSpeed", 10.28, "100%"), brawlerStatGroup(2, "perfection", 4.37, "95%"),
    brawlerStatGroup(3, "attack", 27, "86%"), brawlerStatGroup(4, "defenseIncrease", 2.93, "44%"),
    brawlerSkillGroup(5, "Dominance", "60%"), brawlerSkillGroup(6, "Rampage Boost", "58%"), brawlerSkillGroup(7, "Impact Hit", "44%")
  ],
  cloak: [
    brawlerStatGroup(1, "doubleChance", 1.77, "100%"), brawlerStatGroup(2, "attackIncrease", 1.77, "99%"),
    brawlerStatGroup(3, "attack", 24, "73%"), brawlerStatGroup(4, "accuracy", 43, "28%"),
    brawlerSkillGroup(5, "Dominance", "61%"), brawlerSkillGroup(6, "Rampage Boost", "59%"), brawlerSkillGroup(7, "Impact Hit", "34%")
  ],
  necklace: [
    brawlerStatGroup(1, "attack", 38, "97%"), brawlerStatGroup(2, "accuracy", 70, "64%"),
    brawlerStatGroup(3, "might", 20, "≈63%"), brawlerStatGroup(4, "combatSpeed", 4.37, "≈63%"),
    brawlerStatGroup(5, "precision", 20, "≈59%"), brawlerStatGroup(6, "critical", 54, "58%"),
    brawlerSkillGroup(7, "Dominance", "71%"), brawlerSkillGroup(8, "Rampage Boost", "70%"),
    brawlerSkillGroup(9, "Impact Hit", "63%"), brawlerSkillGroup(10, "Massive Rage", "57%")
  ],
  earring: [
    brawlerStatGroup(1, "attack", 33, "98%"), brawlerStatGroup(2, "accuracy", 61, "68%"),
    brawlerStatGroup(3, "critical", 47, "65%"), brawlerStatGroup(4, "might", 16, "≈64%"),
    brawlerStatGroup(5, "moveSpeed", 6.45, "≈64%"), brawlerStatGroup(6, "precision", 16, "≈60%"),
    brawlerSkillGroup(7, "Dominance", "75%"), brawlerSkillGroup(8, "Rampage Boost", "74%"),
    brawlerSkillGroup(9, "Massive Rage", "68%"), brawlerSkillGroup(10, "Impact Hit", "67%")
  ],
  ring: [
    brawlerStatGroup(1, "attack", 29, "69%"), brawlerStatGroup(2, "might", 14, "≈68%"),
    brawlerStatGroup(3, "precision", 14, "≈64%"), brawlerStatGroup(4, "accuracy", 52, "20%"),
    brawlerSkillGroup(5, "Rampage", "75%"), brawlerSkillGroup(6, "Roundhouse", "74%"),
    brawlerSkillGroup(7, "Flurry", "72%"), brawlerSkillGroup(8, "Chain Fist", "72%")
  ],
  bracelet: [
    brawlerStatGroup(1, "destruction", 15, "100%"), brawlerStatGroup(2, "wisdom", 15, "99%"),
    brawlerStatGroup(3, "illusion", 15, "77%"), brawlerStatGroup(4, "freedom", 15, "62%"),
    brawlerStatGroup(5, "justice", 15, "53%"), brawlerStatGroup(6, "death", 15, "29%")
  ]
});

function normalizeName(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9]/g, "");
}

const classAliases = new Map(Object.entries(CLASSES).flatMap(([key, value]) => [key, value.de, value.en, ...value.aliases].map(alias => [normalizeName(alias), key])));
const statAliases = new Map(Object.entries(STAT_DEFINITIONS).flatMap(([key, value]) => value.aliases.map(alias => [normalizeName(alias), key])));
const slotAliases = new Map(SLOT_RULES.flatMap(rule => rule.slots.map(alias => [normalizeName(alias), rule])));
const positionSlots = new Map(SLOT_RULES.flatMap(rule => rule.positions.map(position => [position, rule])));

export const soulBindingSource = Object.freeze({
  url: "https://wakayashi.gg/aion2#soul-binding",
  updatedAt: "2026-12-07",
  scope: "PvE"
});
export const supportedSoulBindingClasses = Object.freeze(Object.keys(CLASSES));
export const supportedSoulBindingSlots = Object.freeze(SLOT_RULES.map(rule => rule.id));

export function resolveSoulBindingClass(className) {
  const key = classAliases.get(normalizeName(className));
  return key ? { key, ...CLASSES[key] } : null;
}

export function resolveSoulBindingSlot(slotPosName, slotPos) {
  const normalizedName = normalizeName(slotPosName);
  const byName = slotAliases.get(normalizedName);
  if (byName) return byName;
  const fixedSlot = NON_ROLLABLE_SLOTS.get(normalizedName);
  if (fixedSlot) return fixedSlot;
  return Number.isSafeInteger(Number(slotPos)) ? positionSlots.get(Number(slotPos)) || null : null;
}

export function localizedSoulBindingStat(key, language = "de") {
  const stat = STAT_DEFINITIONS[key];
  if (!stat) return String(key || "");
  return language === "de" ? stat.de : stat.en;
}

export function getSoulBindingRecommendation(className, slotPosName, slotPos, language = "de") {
  const classGuide = resolveSoulBindingClass(className);
  const slot = resolveSoulBindingSlot(slotPosName, slotPos);
  if (!classGuide || !slot || slot.rollable === false) return { classGuide, slot, groups: [] };
  const configuredGroups = classGuide.key === "brawler" ? BRAWLER_SLOT_GROUPS[slot.id] || [] : slot.groups;
  const groups = configuredGroups.map(group => {
    let options = [];
    if (group.kind === "stats") {
      options = group.options.map(option => {
        const key = typeof option === "string" ? option : option.key;
        return { ...STAT_DEFINITIONS[key], ...(typeof option === "string" ? {} : option), key };
      });
    } else if (group.kind === "passive") {
      const passive = classGuide.passives[group.passiveIndex];
      options = passive ? [{ de: passive.de, en: passive.en }] : [];
    } else if (group.kind === "skills") {
      options = (group.targetLevel === 20 ? classGuide.skills20 : classGuide.skills16).map(skill => ({ ...skill }));
    } else if (group.kind === "skillLine") {
      options = group.options.map(option => ({ ...option }));
    }
    const labels = options.map(option => language === "de" ? option.de : option.en);
    const label = group.kind === "skills"
      ? (language === "de" ? "Skills auf Ziel-Level " : "Skills at target level ") + group.targetLevel
      : group.kind === "skillLine"
        ? language === "de" ? "Skill-Zeile +1" : "Skill line +1"
      : group.kind === "passive"
        ? (language === "de" ? "Klassenpassiv " : "Class passive ") + (group.passiveIndex + 1)
        : labels.join(group.relation === "all" ? " + " : " / ");
    return { ...group, options, label };
  });
  return { classGuide, slot, groups };
}

function optionMatchesLine(option, line) {
  const name = normalizeName(line?.name);
  if (!name) return false;
  if (option.key) return statAliases.get(name) === option.key;
  const candidates = [option.de, option.en, ...(Array.isArray(option.aliases) ? option.aliases : [])].map(normalizeName).filter(Boolean);
  return candidates.some(candidate => name === candidate || (candidate.length >= 8 && name.includes(candidate)));
}

export function evaluateSoulBindingGroup(group, details) {
  if (!details) return { state: "unknown", matched: [] };
  const lines = group.kind === "stats" ? details.subStats : details.subSkills;
  if (!Array.isArray(lines) || lines.length === 0) return { state: "unknown", matched: [] };
  const matched = lines.filter(line => group.options.some(option => optionMatchesLine(option, line)));
  if (group.relation === "all") {
    const matchedKeys = new Set(matched.flatMap(line => group.options.filter(option => optionMatchesLine(option, line)).map(option => option.key || normalizeName(option.de))));
    const matchedOptionCount = group.options.filter(option => matchedKeys.has(option.key || normalizeName(option.de))).length;
    return { state: matchedOptionCount === group.options.length ? "found" : matchedOptionCount > 0 ? "partial" : "missing", matched };
  }
  return { state: matched.length ? "found" : "missing", matched };
}
