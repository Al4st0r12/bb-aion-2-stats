# BB-Aion 2 Stats

Eigenständiges Desktopprogramm für Windows: Charakterwerte, öffentliche Profilbilder, Event-Zeitplan und ein anpassbares Kompaktfenster. **Dieses Programm ist unabhängig vom Elgato Stream Deck Plugin.** Stream Deck muss dafür nicht installiert sein.

[**Windows-Installer herunterladen**](https://github.com/Al4st0r12/bb-aion-2-stats/releases/latest/download/BB-AION-2-Stats-Setup-1.0.0.exe) · [Alle Releases](https://github.com/Al4st0r12/bb-aion-2-stats/releases) · [Änderungsprotokoll](CHANGELOG.md)

## Programmvorschau

![BB-Aion 2 Stats – Dashboard mit Charakterwerten und Event-Zeitplan](docs/images/bb-aion-2-stats-dashboard.png)

| Kompaktfenster | Benachrichtigungseinstellungen |
| --- | --- |
| ![Kompaktfenster mit immer sichtbaren Event-Timern](docs/images/bb-aion-2-stats-kompaktfenster.png) | ![Einstellungen für Events und Signalton](docs/images/bb-aion-2-stats-benachrichtigungen.png) |

Die Screenshots stammen aus der Programmoberfläche. Sie verwenden **fiktive Beispieldaten** und zeigen keine echten Charakterwerte oder Live-Eventzeiten.

## Funktionen

- Mehrere Charakterprofile mit Region und optionalem Server speichern
- Kampfkraft, Item-Level, Klasse, Level und öffentliches Profilbild anzeigen
- Profilwerte automatisch aktualisieren und den letzten erfolgreichen Abruf lokal behalten
- Für jedes Profil ein kleines, verschiebbares und in der Größe anpassbares Kompaktfenster öffnen
- Deckkraft und Größe einstellen; Positionen werden gespeichert
- Shugo-Festival, Dimensionsüberfall und Abyss-Korridor mit eigenen Icons und sichtbaren Countdowns im Kompaktfenster anzeigen
- Desktopmeldungen mit einstellbarem Ton, Lautstärke oder eigener WAV-, MP3- oder OGG-Datei
- Profilregion auswählen; Eventzeiten folgen dem hinterlegten Zeitplan

## Installation

1. Den [Installer der Version 1.0.0](https://github.com/Al4st0r12/bb-aion-2-stats/releases/latest/download/BB-AION-2-Stats-Setup-1.0.0.exe) herunterladen.
2. Die heruntergeladene Datei öffnen und den Schritten des Installers folgen.
3. BB-Aion 2 Stats über das Startmenü oder die Desktopverknüpfung öffnen.
4. Charaktername und Region eintragen. Bei Bedarf den Server ergänzen und **Profil laden** wählen.
5. Über das Fenster-Symbol beim Profil das Kompaktfenster öffnen. Es lässt sich verschieben, in der Größe ändern und über das Zahnrad einstellen.

Das Programm benötigt weder das Stream Deck noch das Elgato Plugin. Windows kann beim Installer auf einen nicht signierten Herausgeber hinweisen, da für dieses Open-Source-Projekt derzeit kein Code-Signing-Zertifikat verwendet wird.

## Zeitplan und Daten

Charakterdaten werden von öffentlichen AION-2-Profilinformationen gelesen. Die Profilauswahl und der letzte erfolgreiche Abruf bleiben lokal auf diesem PC. Das Programm liest weder den Spielprozess noch Kontozugangsdaten aus und erkennt nicht automatisch, welcher Charakter gerade im Spiel aktiv ist.

Die Event-Countdowns und Benachrichtigungen verwenden den eingebauten Zeitplan. Spontane Spieländerungen und Live-Ergebnisse werden nicht abgerufen; prüfe den tatsächlichen Eventstatus im Spiel.

## Quellcode und Build

Voraussetzung: Node.js 24 oder neuer. Im Projektordner:

```powershell
npm ci
npm start
```

Windows-Installer erstellen:

```powershell
npm run dist:installer
```

Portable Version erstellen:

```powershell
npm run dist:portable
```

Die Build-Dateien liegen im Ordner `release/`. Der Quellcode für Oberfläche, Datenabfrage und Event-Zeitplan liegt in `electron/` und `src/`.

## Stream-Deck-Plugin

Das Elgato Stream Deck Plugin ist ein **separates Projekt** und wird hier nicht mitinstalliert oder mitgeliefert: [AION 2 Stats Stream Deck Plugin](https://github.com/Al4st0r12/aion2-streamdeck-plugin).

## Lizenz und Spielinhalte

Der Programmquellcode steht unter der MIT-Lizenz. AION-2-Namen, Klassen- und Eventgrafiken gehören den jeweiligen Rechteinhabern und werden in diesem Projekt nur zur Kennzeichnung der Spielinhalte verwendet. Sie sind nicht Teil der MIT-Lizenz; Details stehen in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
