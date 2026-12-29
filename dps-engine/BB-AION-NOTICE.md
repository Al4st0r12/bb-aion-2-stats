# DPS-Begleiter – Herkunft und Änderungen

Der DPS-Auswertungskern in diesem Verzeichnis ist vom öffentlichen [A2Tools DPS Meter](https://github.com/taengu/A2Tools-DPS-Meter) abgeleitet. Verwendeter Upstream-Stand ist Version 2.1.24, Commit [`cb61f7b50b6454ffd9a5a0dd7165dda00190e5d5`](https://github.com/taengu/A2Tools-DPS-Meter/tree/cb61f7b50b6454ffd9a5a0dd7165dda00190e5d5). Es handelt sich weiterhin um abgeleiteten Quellcode. Die vollständige Lizenz steht in `LICENSE` und im Repository-Hauptordner. Dieses Projekt ist unter **GPL-3.0-only** veröffentlicht.

Der BB-AION-2.0.0-Stand wurde am 16.12.2026 veröffentlicht. BB-AION-Anpassungen umfassen Produktname und Gestaltung, eigene Einstellungen und Themes, lokale Hintergrundbilder sowie die Steuerung aus der Windows-App. Ein Kampf wird nach 90 Sekunden ohne Aktivität aus der Live-Anzeige entfernt und bleibt in der lokalen Historie erhalten. Das Meter startet nur nach ausdrücklicher Auswahl und verarbeitet Spielpakete lokal.

Version 2.1.0 (27.12.2026) ergänzt `src-tauri/src/capture/pets.rs` und `src-tauri/src/pet_bridge.rs`. Sie lesen Pet-Liste, Seelen, Monster in Reichweite und die eigene Position aus den bereits erfassten Spielpaketen und übergeben sie als lokale Dateien an die Windows-App. Die Paketaufbauten stammen aus „Shugo's Ledger“ (taengu/A2Tools-Plugins, GPL-3.0).

Version 2.1.3 (28.12.2026) ergänzt den Kampfbericht (`public/src/js/fightReport.js`, `fightReportModel.js`, `src/bb-report.css`), sechs Designs (`src/bb-designs.css`) und die Hilfe in den Einstellungen (`public/src/js/settingsHelp.js`, `src/bb-help.css`). Der Rust-Teil speichert je Tod die letzten Monstertreffer (`DeathPoint.hits`). Geändert sind außerdem `details.js`, `fightReplay.js`, `fightCompare.js`, `buffTimeline.js`, `core.js`, `tauriBridge.js` und die Sprachdateien.

Version 2.1.3 zeichnet außerdem die ersten sechs Designs neu und ergänzt drei Designs mit eigenen Figuren (`src/mascots`, erzeugt von `tools/build-mascots.py` im Hauptprojekt, GPL-3.0-only) und den Befehl `bb_design`, der den Namen des Designs als `dps-design.json` an die Windows-App übergibt.

Version 2.1.4 (29.12.2026) behebt in `public/src/js/settingsHelp.js`, dass das Fragezeichen die Klicks auf die Schalter abfing. `capture/pets.rs` gibt eine Pet-Liste ohne bekannten Charakter nach 2 Sekunden weiter und reicht den Besitzer als Ereignis `owner` nach.

## Umfang der Windows-Ausgabe

Der Windows-Build verwendet die Cargo-Features `desktop,bb-public-profile` ohne das optionale `online`-Cargo-Feature. A2Tools-Konten, Uploads, Berichte, Cloud-Overlaydienste und deren Online-Updateprüfung sind damit nicht Bestandteil des Builds. Die optionale Charakterklassenerkennung fragt öffentliche NC-Profile ab. Kampfdaten und Einstellungen bleiben lokal. Interne Schlüssel und Datenformate mit früheren Produktpräfixen werden zur Kompatibilität mit vorhandenen lokalen Einstellungen und Kampfverläufen beibehalten.

## Bauen

Voraussetzungen sind Node.js, Rust mit MSVC-Toolchain und Npcap. Aus diesem Ordner erstellt `npm run build:bb-aion:local` den Windows-DPS-Begleiter. Der vollständige Windows-Installer wird im Projekt-Hauptordner mit `npm run dist:installer` gebaut.
