# Hinweise zu Herkunft und Drittinhalten

## DPS-Begleiter

Der Quellcode unter `dps-engine/` ist vom [A2Tools DPS Meter](https://github.com/taengu/A2Tools-DPS-Meter) abgeleitet. Verwendeter Upstream-Stand ist Version 2.1.24, Commit [`cb61f7b`](https://github.com/taengu/A2Tools-DPS-Meter/tree/cb61f7b50b6454ffd9a5a0dd7165dda00190e5d5). Die vollständige GPL-Lizenz liegt unter `LICENSE` und `dps-engine/LICENSE`. BB-AION-Änderungen und Build-Umfang stehen kompakt in `dps-engine/BB-AION-NOTICE.md`.

Der Windows-Build wird ohne das optionale `online`-Cargo-Feature erstellt. Er verarbeitet Kampfprotokolle lokal und enthält keine A2Tools-Konten, Kampf-Uploads oder A2Tools-Online-Updateprüfung. Veraltete interne Kennungen bleiben ausschließlich für die Kompatibilität mit bereits gespeicherten lokalen Einstellungen und Kampfverläufen erhalten.

## Weitere Drittinhalte

- **Pet-Daten und Pet-Auswertung** (`electron/data/pet-catalog.json`, `electron/pet-tracker.mjs`, `dps-engine/src-tauri/src/capture/pets.rs`) beruhen auf „Shugo's Ledger“ aus [taengu/A2Tools-Plugins](https://github.com/taengu/A2Tools-Plugins/tree/67e4455d3aedc583671fb3e93e29bf98aaed1f1f/plugins/pet-souls), Stand 18.12.2026, GPL-3.0. Geändert und portiert am 27.12.2026. Kartenbilder und Spawnpunkte von Aion 2 Timers wurden nicht übernommen.
- **Pet-Porträts** © NCSOFT. Sie sind nicht enthalten: Das Programm lädt sie bei Bedarf von `assets.playnccdn.com`. Die Embleme, die ohne Bild erscheinen, sind eigene Zeichnungen.
- **Gebietskarten** (`assets/maps`, `electron/data/map-areas.json`) aus [AION2 Interactive Map](https://github.com/aion2-interactive-map/aion2-interactive-map/tree/89ce3984d569ff1a03ee6311d064231211212981), © 2025 Yihao Liu (tc-imba), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): nur nichtkommerziell, mit Quellenangabe. Geändert am 27.12.2026: Bilder zusammengefasst. Kartengrafik © NCSOFT. Der Website-Text des Projekts nennt für seine Ressourcen die GPL; bis der Autor das klärt, gelten hier die engeren Bedingungen.
- **Boss-Enrage-Daten** beruhen auf `boss_rage.json` aus [SkeeveAN/Aion-DPS-Meter](https://github.com/SkeeveAN/Aion-DPS-Meter/blob/8241321bef7eda8d5bae4746d2330b5388f19c24/Client/assets/aion2/npcs/boss_rage.json), Clientstand 2.0.16 vom 16.12.2026. Diese Daten stehen unter MIT-Lizenz. Quell- und Copyright-Hinweis sowie vollständiger Lizenztext befinden sich in `dps-engine/public/src/js/bb-enrage.js`.
- **AION 2** ist ein Spiel von NCSOFT. Spielnamen, Klassenbezeichnungen und Spielgrafiken sind Eigentum von NCSOFT beziehungsweise den jeweiligen Rechteinhabern. Das Brawler-Klassenicon stammt aus dem [offiziellen NCSOFT-CDN](https://assets.playnccdn.com/static-aion2/characters/img/class/class_icon_fighter.png).
- **Inter** wird unter der [SIL Open Font License 1.1](assets/fonts/OFL-Inter.txt) mitgeliefert.
- **Seelenbindungsempfehlungen** verwenden öffentlich lesbare PvE-Angaben von [Wakayashi.gg](https://wakayashi.gg/aion2) sowie ausgewählte Brawler-Daten von [GamersTogether](https://aion2.gamerstogether.cz/en/soul-bind/brawler/). Sie sind Drittanbieterhinweise, keine offiziellen NCSOFT-Vorgaben.
- **Electron, TypeScript und weitere Abhängigkeiten** behalten ihre jeweiligen Lizenzen, die in den Paketmanifesten aufgeführt sind.

Die Stream-Deck-Erweiterung wird getrennt entwickelt und ist nicht Bestandteil dieses Repositorys.
