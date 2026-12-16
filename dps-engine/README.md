# BB-AION 2 Stats 2.0.0 – DPS-Begleiter

Der optionale DPS-Begleiter zeigt Kampfschaden, Fähigkeiten und den Kampfverlauf lokal auf diesem PC an. Er ist in die eigenständige Windows-App BB-AION 2 Stats eingebunden und bleibt vom Stream-Deck-Plugin getrennt.

## Lokaler Build

Voraussetzungen sind Node.js, Rust mit MSVC-Toolchain und Npcap.

Im Ordner <code>dps-engine</code> erstellt dieser Befehl den Windows-Begleiter:

~~~powershell
npm ci
npm run build:bb-aion:local
~~~

Der Build liegt unter <code>src-tauri/target/release/bb-aion-2-stats-dps.exe</code>. Der Installer für die komplette Windows-App wird vom Projektordner eine Ebene höher mit <code>npm run dist:installer</code> gebaut.

## Laufzeit und Netzwerk

Der private lokale Build schaltet das optionale <code>online</code>-Cargo-Feature aus. Dadurch sind A2Tools-Konten, Kampf-Uploads, Supportfunktionen und deren Update-Endpunkte nicht enthalten. Die Windows-App kann für öffentliche Charakterdaten den AION-2-Profilendienst abfragen. Fähigkeiten- und Effektgrafiken werden vom offiziellen NCSOFT-AION-2-CDN geladen. Kampfdaten und Historie bleiben lokal.

## Herkunft und Lizenz

Der DPS-Auswertungskern ist vom [A2Tools DPS Meter](https://github.com/taengu/A2Tools-DPS-Meter) abgeleitet. Der verwendete Quellstand und die BB-AION-Änderungen sind in <code>BB-AION-NOTICE.md</code> dokumentiert. Die vollständige Lizenz liegt in <code>LICENSE</code> und im Projekt-Hauptordner. Das gesamte Projekt wird unter <strong>GPL-3.0-only</strong> veröffentlicht. Die Herkunfts- und Copyright-Hinweise bleiben Bestandteil des Quellcodes.
