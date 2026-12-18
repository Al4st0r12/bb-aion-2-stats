import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/bb-theme.css", import.meta.url), "utf8");
const appearance = readFileSync(new URL("../public/src/js/bb-appearance.js", import.meta.url), "utf8");
const core = readFileSync(new URL("../public/src/js/core.js", import.meta.url), "utf8");
const bridge = readFileSync(new URL("../public/src/js/tauriBridge.js", import.meta.url), "utf8");
const appRust = readFileSync(new URL("../src-tauri/src/app.rs", import.meta.url), "utf8");
const cargo = readFileSync(new URL("../src-tauri/Cargo.toml", import.meta.url), "utf8");
const notice = readFileSync(new URL("../BB-AION-NOTICE.md", import.meta.url), "utf8");
const privacy = readFileSync(new URL("../docs/PRIVACY.md", import.meta.url), "utf8");
const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const locales = ["de", "en", "es", "fr", "ja", "ko", "pt", "ru", "tr", "zh-Hans", "zh-Hant"];

test("BB-AION design page includes local image, crop, drag, zoom and rotate controls", () => {
  for (const token of ["settingsSection-bbDesign", "bbDesignChoose", "bbDesignTarget", "bbDesignStage", "bbDesignZoom", "bbDesignRotation", "bbDesignOpacity", "bbDesignResetCrop"]) {
    assert.ok(html.includes(token), `missing design control ${token}`);
  }
  assert.doesNotMatch(html, /type="file"/);
  assert.match(html, /<button class="settingsAction bbDesignChoose" type="button">/);
  assert.match(appearance, /chooseButton\?\.addEventListener\("click", async/);
  assert.match(appearance, /typeof chooseBackgroundImage !== "function"/);
  assert.match(bridge, /invoke\("choose_background_image"/);
  assert.match(html, /tauriBridge\.js\?v=202c1/);
  assert.match(html, /bb-appearance\.js\?v=4/);
  assert.match(appRust, /async fn choose_background_image[\s\S]*?pick_image\([\s\S]*?image\/webp/);
  assert.match(appearance, /createImageBitmap\(file, \{ imageOrientation: "from-image" \}\)/);
  assert.match(appearance, /toDataURL\("image\/webp", 0\.8\)/);
  assert.match(appearance, /1280 \/ bitmap\.width/);
  assert.match(appearance, /bbAion\.dps\.design\.v1/);
  assert.match(appearance, /never uploaded/i);
  assert.doesNotMatch(styles, /bbDesignFileInput/);
  assert.match(styles, /bbThemeSwatch i:nth-child\(n\) \{ height:auto; \}/);
});

test("the design editor previews the complete DPS meter and applies the chosen image to its full frame", () => {
  assert.match(html, /class="bbDesignStage meter bbDesignPreviewMeter"/);
  for (const token of ['class="bb-character-card', 'class="header bbDesignPreviewHeaderRow', 'class="bossHpBar', 'class="list hasRows barPreviewList bbDesignPreviewRows', 'class="meterFooter']) {
    assert.ok(html.includes(token), `preview is missing ${token}`);
  }
  assert.match(html, /class="bbMeterImageClip"[\s\S]*class="bb-meter-user-art"/);
  assert.match(html, /class="bb-meter-user-fill"/);
  assert.match(html, /bbDesign\.previewSample/);
  assert.match(appearance, /const applyImageToMeter = \(meter, record\)/);
  assert.match(appearance, /applyImageToMeter\(previewMeter, editingRecord\)/);
  assert.match(appearance, /applyImageToMeter\(meter, runtimeRecord\(\)\)/);
  assert.match(appearance, /image\.style\.objectFit = record\.fit/);
  assert.match(styles, /\.bb-meter-user-art \{[\s\S]*object-position:center/);
  assert.match(styles, /\.bb-meter-user-fill \{ z-index:0; object-fit:cover; filter:blur/);
  assert.match(styles, /bbDesignPreviewMeter > \.header[\s\S]*display:flex !important/);
  assert.match(styles, /bbDesignPreviewMeter > \.bossHpBar[\s\S]*display:block !important/);
});

test("custom DPS backgrounds show the full image over a filled frame and migrate old crops", () => {
  assert.match(appearance, /fit: "contain", fitVersion: 3, layoutVersion: 5/);
  assert.match(appearance, /const hasCurrentLayout = Number\(value\.layoutVersion\) >= 5/);
  assert.match(appearance, /fit: hasCurrentLayout && value\.fit === "cover" \? "cover" : "contain"/);
  assert.match(appearance, /x: hasCurrentLayout \? clamp\(value\.x, -50, 50\) : 0/);
  assert.match(appearance, /y: hasCurrentLayout \? clamp\(value\.y, -50, 50\) : 0/);
  assert.match(appearance, /zoom: hasCurrentLayout \? clamp\(value\.zoom, value\.fit === "cover" \? 1 : 0\.8, 2\.4\) : 1/);
  assert.match(appearance, /thumbnail\.style\.objectFit = "contain"/);
  assert.match(appearance, /editingRecord\.layoutVersion = 5/);
  assert.match(appearance, /fit: "contain", fitVersion: 3, layoutVersion: 5, zoom: 1/);
  assert.match(html, /data-bb-fit="cover"[\s\S]*?class="isActive" data-bb-fit="contain"/);
});

test("the private Windows build has accurate GPL and network disclosures without A2Tools UI branding", () => {
  assert.match(cargo, /^license = "GPL-3\.0-only"$/m);
  assert.match(notice, /A2Tools DPS Meter[\s\S]*?GPL-3\.0-only/);
  assert.match(notice, /ohne das optionale `online`-Cargo-Feature/);
  assert.match(privacy, /ohne das optionale `online`-Cargo-Feature/);
  assert.match(privacy, /api-search\.plaync\.com/);
  assert.match(privacy, /nicht hochgeladen/i);
  assert.match(packageJson.scripts["build:bb-aion:local"], /--no-default-features --features desktop,bb-public-profile/);
  assert.doesNotMatch(packageJson.scripts["build:bb-aion:local"], /\bonline\b/);
  for (const source of [html, appearance, bridge, core]) {
    assert.doesNotMatch(source, /a2tools\.app|github\.com\/taengu|A2Tools DPS Meter/i);
  }
});

test("six BB-AION palettes and redesigned branded settings are present", () => {
  for (const theme of ["abyss", "shugo", "dimension", "frost", "emerald", "crimson"]) {
    assert.ok(html.includes(`data-bb-theme-choice="${theme}"`));
    assert.ok(styles.includes(`data-bb-theme="${theme}"`));
  }
  assert.ok(html.includes("bbSettingsBrand"));
  assert.ok(styles.includes(".settingsPanel .bbSettingsBrand"));
  for (const design of ["abyss", "shugo", "dimension", "frost", "emerald", "crimson"]) {
    assert.match(styles, new RegExp(`data-bb-theme="${design}"\\] \\.bb-character-card`));
  }
  assert.match(styles, /grid-template-columns:216px minmax\(0,1fr\)/);
  assert.match(styles, /bbThemeChoice strong[\s\S]*white-space:normal/);
  for (const theme of ["abyss", "shugo", "dimension", "frost", "emerald", "crimson"]) {
    assert.match(styles, new RegExp(`data-bb-theme="${theme}"\\] \\.meter`));
  }
});

test("crimson is a red-first BB-AION design across the tracker and settings surfaces", () => {
  assert.match(appearance, /"emerald", "crimson"/);
  assert.match(styles, /data-bb-theme="crimson"\] \.meter[\s\S]*background:radial-gradient\(ellipse at 92% 0%,rgba\(195,28,54/);
  assert.match(styles, /data-bb-theme="crimson"\] \.settingsPanel[\s\S]*linear-gradient\(145deg,rgba\(43,10,20/);
  assert.match(styles, /data-bb-theme="crimson"\] \.detailsPanel[\s\S]*background:radial-gradient/);
  assert.match(styles, /settingsWindow\[data-bb-theme="crimson"\] \.settingsPanel \.bbDesignPreviewMeter[\s\S]*linear-gradient\(145deg,#2c0c16,#16070d\)/);
});

test("every tracker language has the new design and reset strings", () => {
  const required = ["nav", "emptyCharacter", "emptyCharacterHelp", "imageSaved", "fightResetValue", "previewBoss", "previewPlayer", "previewSample", "themeCrimson", "themeCrimsonNote"];
  for (const lang of locales) {
    const data = JSON.parse(readFileSync(new URL(`../src/data/i18n/ui/${lang}.json`, import.meta.url), "utf8"));
    for (const key of required) assert.ok(data.bbDesign?.[key], `${lang} missing bbDesign.${key}`);
  }
});

test("startup ignores a previously auto-detected character and waits for current identity", () => {
  assert.match(core, /const profileMatches = !!name && !!hint && name\.toLowerCase\(\)/);
  assert.match(core, /manualSelection = this\.safeGetSetting\(this\.storageKeys\.userNameManualSelection\) === "true"/);
  assert.match(core, /selectedName = manualSelection \? storedName : ""/);
  assert.match(core, /clearGameCharacterIdentity\(\)/);
  assert.match(core, /bbDesign\.recognizingCharacter/);
  assert.match(core, /bbDesign\.waitingForConnection/);
  const titleCheckStart = core.indexOf("checkAion2WindowTitle()");
  const titleParserStart = core.indexOf("parseCharacterNameFromWindowTitle(", titleCheckStart);
  assert.ok(titleCheckStart >= 0 && titleParserStart > titleCheckStart);
  assert.doesNotMatch(core.slice(titleCheckStart, titleParserStart), /parseCharacterNameFromWindowTitle/);
  assert.doesNotMatch(appearance, /safeGet\("dpsMeter\.userName"\)/);
});

test("website button uses a CSP-safe event binding and the external link bridge reports errors", () => {
  assert.match(html, /data-bb-open-url="https:\/\/bbaion\.nightclubcity\.de\//);
  assert.doesNotMatch(html, /onclick=.*openBrowser/);
  assert.match(core, /\.bbAionButton\[data-bb-open-url\]/);
  assert.match(bridge, /Could not open the external link/);
  assert.match(bridge, /setWindowTitle\(title\)/);
  assert.match(core, /syncMeterWindowTitle\(nextTargetLabel\)/);
});

test("theme cards explain their different designs and keep labels readable", () => {
  for (const lang of locales) {
    const data = JSON.parse(readFileSync(new URL(`../src/data/i18n/ui/${lang}.json`, import.meta.url), "utf8"));
    for (const key of ["themeAbyssNote", "themeShugoNote", "themeDimensionNote", "themeFrostNote", "themeEmeraldNote", "themeCrimsonNote", "imageProcessing", "recognizingCharacter", "waitingForServer", "waitingForRegion", "waitingForConnection"]) {
      assert.ok(data.bbDesign?.[key], `${lang} missing bbDesign.${key}`);
    }
    assert.ok(data.target?.waitingForEnemy, `${lang} missing target.waitingForEnemy`);
  }
});

test("main meter clears combat data after 90 seconds of inactivity", () => {
  assert.match(core, /autoResetMs: .*90000/);
  assert.match(core, /onAutoReset: .*resetDps/);
  assert.match(appearance, /window\.addEventListener\("bbAionCharacterChanged"/);
});
