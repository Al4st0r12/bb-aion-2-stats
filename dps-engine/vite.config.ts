import { defineConfig } from "vite";
import { readFileSync, writeFileSync, copyFileSync, cpSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST;
// The platform `tauri build` builds for (it sets this for beforeBuildCommand).
// @ts-expect-error process is a nodejs global
const platform: string = process.env.TAURI_ENV_PLATFORM || "";
// Windows never draws with the Noto CJK fonts: its own (Microsoft YaHei UI,
// JhengHei UI) come first in --cjk-font-stack and are on every Windows 10/11.
// Linux needs them. 5.2 MB a build, nearly all of it incompressible.
const dropCjkFonts = platform === "windows";
const CJK_FONTS = ["noto-sans-sc", "noto-sans-tc"];
const LOCAL_ONLY_EXCLUDED_PUBLIC_FILES = new Set([
  "plugin-dock.html",
  "src/js/pluginDock.js",
  "src/js/pluginDock.css",
  "src/js/checkRelease.js",
  "src/js/changelog.js",
  "src/js/feedback.js",
  "src/js/pluginFrame.js",
  "src/js/pluginIcons.js",
  "src/js/pluginSettings.js",
]);

// A release's public folder: the files git tracks under public/, never what
// else lies there on the building PC (a stale index.html, an old copy of the
// translations shipped in 2.1.17), plus what the plugin below adds to it.
// Without git (a source tarball), public/ as it is.
// @ts-expect-error process is a nodejs global
const root: string = process.cwd();
function freshPublic(): string | null {
  let files: string[];
  try {
    files = execFileSync("git", ["ls-files", "-z", "public"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  } catch {
    files = [];
  }
  if (!files.length) {
    // No git on this PC, or no repository: public/ as it is, without what
    // earlier builds generated there (the plugin below writes both afresh).
    const generated = /^(index\.html$|i18n\/|data\/)/;
    const visit = (dir: string, rel = ""): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return visit(join(dir, entry.name), childRel);
      return generated.test(childRel) ? [] : [`public/${childRel}`];
    });
    files = visit(join(root, "public"));
  }
  // Newly added local BB-Aion UI modules may be intentionally untracked while
  // a private build is being tested. Include them in the package so a local
  // installer never ships an index.html that references a missing script.
  const localBuildFiles = ["public/src/js/fightInsights.js", "public/src/js/nativePvpWindow.js", "public/src/js/fightOverview.js", "public/src/js/fightReportAnalysis.js", "public/src/js/fightReportModel.js", "public/src/js/fightReport.js", "public/src/js/settingsHelp.js"];
  for (const file of localBuildFiles) {
    if (!files.includes(file) && existsSync(join(root, file))) files.push(file);
  }
  if (!files.includes("public/src/js/bb-enrage.js")) {
    throw new Error("Missing required tracker script public/src/js/bb-enrage.js in build inputs");
  }
  const out = join(root, ".public-build");
  rmSync(out, { recursive: true, force: true });
  for (const file of files) {
    const rel = file.slice("public/".length);
    if (LOCAL_ONLY_EXCLUDED_PUBLIC_FILES.has(rel)) continue;
    if (dropCjkFonts && CJK_FONTS.some((font) => rel.startsWith(`vendor/fonts/${font}/`))) continue;
    mkdirSync(dirname(join(out, rel)), { recursive: true });
    copyFileSync(join(root, file), join(out, rel));
  }
  return out;
}

// https://vite.dev/config/
export default defineConfig(async ({ command }) => {
  const publicDir = command === "build" ? freshPublic() : null;
  return {
    publicDir: publicDir ?? "public",

    plugins: [{
      name: "ui-resources",
      configResolved(config) {
        const dataDir = join(config.publicDir, "data");
        mkdirSync(dataDir, { recursive: true });
        copyFileSync(join(config.root, "src/data/skill_icons.json"), join(dataDir, "skill_icons.json"));
        // Buff icons for Details (read when its Buffs section first opens).
        copyFileSync(join(config.root, "src/data/abnormals.json"), join(dataDir, "abnormals.json"));
        // The translations, read by the pages and (built into the app) by the
        // meter itself: data_files.rs. Shipped only here.
        cpSync(join(config.root, "src/data/i18n"), join(config.publicDir, "i18n"), { recursive: true });
        // Keep upstream translations intact; only package active local controls.
        const ui = join(config.publicDir, "i18n", "ui");
        for (const file of readdirSync(ui).filter(f => f.endsWith(".json"))) {
          const path = join(ui, file);
          const data = JSON.parse(readFileSync(path, "utf8"));
          const unused = /^(account|backup|backupPrompt|accountPromo|partyPromo|discordPromo|discord|changelog|feedback|support|update|updates|pluginDock|pluginUpdatePrompt|plugins|pluginsGroup|hidePins|showDockBtn|showRefreshPluginsBtn|refreshPlugins|pluginDevMode|pluginAutoUpdate|sendLogs|streamOverlay|previewUpload.*|previewDone|upload.*|parse[A-Z].*|parse|showSupporterColors.*|sharingNotice|sharing|presence)$/;
          writeFileSync(path, JSON.stringify(data, (key, value) => unused.test(key) ? undefined : value));
        }
      },
      // Without the CJK fonts (Windows), no links to them.
      transformIndexHtml(html) {
        if (!dropCjkFonts) return html;
        return html.replace(/\s*<link[^>]*href="\/vendor\/fonts\/noto-sans-(?:sc|tc)\/index\.css"[^>]*\/>/g, "");
      },
    }],

    // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
    //
    // 1. prevent Vite from obscuring rust errors
    clearScreen: false,
    // 2. tauri expects a fixed port, fail if that port is not available
    server: {
      port: 1420,
      strictPort: true,
      host: host || false,
      hmr: host
        ? {
            protocol: "ws",
            host,
            port: 1421,
          }
        : undefined,
      watch: {
        // 3. tell Vite to ignore watching `src-tauri`
        ignored: ["**/src-tauri/**"],
      },
    },
  };
});
