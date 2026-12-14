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
  const groups = slot.groups.map(group => {
    let options = [];
    if (group.kind === "stats") {
      options = group.options.map(key => ({ key, de: STAT_DEFINITIONS[key].de, en: STAT_DEFINITIONS[key].en }));
    } else if (group.kind === "passive") {
      const passive = classGuide.passives[group.passiveIndex];
      options = passive ? [{ de: passive.de, en: passive.en }] : [];
    } else if (group.kind === "skills") {
      options = (group.targetLevel === 20 ? classGuide.skills20 : classGuide.skills16).map(skill => ({ ...skill }));
    }
    const labels = options.map(option => language === "de" ? option.de : option.en);
    const label = group.kind === "skills"
      ? (language === "de" ? "Skills auf Ziel-Level " : "Skills at target level ") + group.targetLevel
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
  const candidates = [option.de, option.en].map(normalizeName).filter(Boolean);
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
