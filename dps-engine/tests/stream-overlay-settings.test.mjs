import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test("BB-Aion does not expose the retired A2Tools overlay controls or IPC", () => {
  const commands = read('src-tauri/src/app.rs').split('tauri::generate_handler![').at(-1).split(']')[0];
  for (const command of ['stream_overlay_status', 'stream_overlay_configure', 'stream_overlay_new_key',
    'account_begin_link', 'upload_fight', 'backup_now', 'plugin_catalog', 'send_logs_to_dev']) {
    assert.doesNotMatch(commands, new RegExp('\\b' + command + '\\b'));
  }
  assert.doesNotMatch(read('index.html'), /streamOverlayGroup|pluginDock\.js/);
  assert.match(read('public/src/js/tauriBridge.js'), /http:\/\/127\.0\.0\.1:\d+\/api\/dps-publish/);
});
