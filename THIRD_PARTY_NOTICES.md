# Hinweise zu Herkunft und Drittinhalten

## DPS-Begleiter

Der Quellcode unter `dps-engine/` ist vom [A2Tools DPS Meter](https://github.com/taengu/A2Tools-DPS-Meter) abgeleitet. Verwendeter Upstream-Stand ist Version 2.1.24, Commit [`cb61f7b`](https://github.com/taengu/A2Tools-DPS-Meter/tree/cb61f7b50b6454ffd9a5a0dd7165dda00190e5d5). Die vollständige GPL-Lizenz liegt unter `LICENSE` und `dps-engine/LICENSE`. BB-AION-Änderungen und Build-Umfang stehen kompakt in `dps-engine/BB-AION-NOTICE.md`.

Der Windows-Build wird ohne das optionale `online`-Cargo-Feature erstellt. Er verarbeitet Kampfprotokolle lokal und enthält keine A2Tools-Konten, Kampf-Uploads oder A2Tools-Online-Updateprüfung. Veraltete interne Kennungen bleiben ausschließlich für die Kompatibilität mit bereits gespeicherten lokalen Einstellungen und Kampfverläufen erhalten.

## Weitere Drittinhalte

- **Boss-Enrage-Daten** beruhen auf `boss_rage.json` aus [SkeeveAN/Aion-DPS-Meter](https://github.com/SkeeveAN/Aion-DPS-Meter/blob/8241321bef7eda8d5bae4746d2330b5388f19c24/Client/assets/aion2/npcs/boss_rage.json), Clientstand 2.0.16 vom 16.12.2026. Diese Daten stehen unter MIT-Lizenz. Quell- und Copyright-Hinweis sowie vollständiger Lizenztext befinden sich in `dps-engine/public/src/js/bb-enrage.js`.
- **AION 2** ist ein Spiel von NCSOFT. Spielnamen, Klassenbezeichnungen und Spielgrafiken sind Eigentum von NCSOFT beziehungsweise den jeweiligen Rechteinhabern. Das Brawler-Klassenicon stammt aus dem [offiziellen NCSOFT-CDN](https://assets.playnccdn.com/static-aion2/characters/img/class/class_icon_fighter.png).
- **Inter** wird unter der [SIL Open Font License 1.1](assets/fonts/OFL-Inter.txt) mitgeliefert.
- **Seelenbindungsempfehlungen** verwenden öffentlich lesbare PvE-Angaben von [Wakayashi.gg](https://wakayashi.gg/aion2) sowie ausgewählte Brawler-Daten von [GamersTogether](https://aion2.gamerstogether.cz/en/soul-bind/brawler/). Sie sind Drittanbieterhinweise, keine offiziellen NCSOFT-Vorgaben.
- **Electron, TypeScript und weitere Abhängigkeiten** behalten ihre jeweiligen Lizenzen, die in den Paketmanifesten aufgeführt sind.

Die Stream-Deck-Erweiterung wird getrennt entwickelt und ist nicht Bestandteil dieses Repositorys.
