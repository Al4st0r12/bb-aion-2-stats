const classIcons = Object.freeze({
  assassin: "class_icon_assassin.png", assassine: "class_icon_assassin.png",
  chanter: "class_icon_chanter.png", kantor: "class_icon_chanter.png",
  cleric: "class_icon_cleric.png", kleriker: "class_icon_cleric.png",
  elementalist: "class_icon_elementalist.png", elementarmagier: "class_icon_elementalist.png",
  gladiator: "class_icon_gladiator.png", ranger: "class_icon_ranger.png", jaeger: "class_icon_ranger.png", jager: "class_icon_ranger.png",
  sorcerer: "class_icon_sorcerer.png", zauberer: "class_icon_sorcerer.png",
  templar: "class_icon_templar.png", templer: "class_icon_templar.png",
  brawler: "class_icon_brawler.png", fighter: "class_icon_brawler.png", faustkampfer: "class_icon_brawler.png",
  pugilist: "class_icon_brawler.png", fistmaster: "class_icon_brawler.png",
  "권성": "class_icon_brawler.png", "拳星": "class_icon_brawler.png", "拳聖": "class_icon_brawler.png"
});

const brawlerAliases = Object.freeze(["brawler", "fighter", "faustkampfer", "pugilist", "fistmaster", "권성", "拳星", "拳聖"]);

function normalizedClassName(value) {
  return String(value || "")
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLocaleLowerCase()
    .replace(/[\s_-]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function isBrawlerClass(className) {
  const key = normalizedClassName(className);
  return brawlerAliases.some(alias => key.includes(alias));
}

export function resolveClassIcon(className) {
  const key = normalizedClassName(className);
  if (!key) return null;

  if (classIcons[key]) return classIcons[key];
  if (isBrawlerClass(key)) return classIcons.brawler;
  return null;
}

export function localizedClassName(className, language = "de") {
  if (isBrawlerClass(className)) return language === "de" ? "Faustkämpfer" : "Brawler";
  return String(className || "");
}

export function shouldUseProfileImage(className) {
  return !isBrawlerClass(className);
}
