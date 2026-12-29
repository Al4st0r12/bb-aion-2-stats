# BB-Aion 2 Stats

BB-Aion 2 Stats zeigt dir unter Windows deine Charakterwerte, Ausrüstung, Seelenbindungsempfehlungen und Event-Timer. Mit dem optionalen DPS-Meter kannst du im Spiel den Gruppenschaden, die OD-Energie und bei unterstützten Bossen die Zeit bis zum Enrage verfolgen.

**Für das DPS-Meter musst du [Npcap](https://npcap.com/#download) separat installieren.** Für Profile, Ausrüstung und Event-Timer reicht die Windows-App. Ein Stream Deck brauchst du für keine dieser Funktionen.

[Zur Schritt-für-Schritt-Anleitung](#installation)

[**Windows-Installer herunterladen · v2.1.4**](https://github.com/Al4st0r12/bb-aion-2-stats/releases/download/v2.1.4/BB-AION-2-Stats-Setup-2.1.4.exe) · [Alle Releases](https://github.com/Al4st0r12/bb-aion-2-stats/releases) · [Änderungsprotokoll](CHANGELOG.md)

## Programmvorschau

![BB-Aion 2 Stats – Dashboard mit Charakterwerten, aktueller Ausrüstung und Event-Zeitplan](docs/images/bb-aion-2-stats-dashboard.png)

| Kompaktfenster | Benachrichtigungseinstellungen |
| --- | --- |
| ![Kompaktfenster mit immer sichtbaren Event-Timern](docs/images/bb-aion-2-stats-kompaktfenster.png) | ![Einstellungen für Events und Signalton](docs/images/bb-aion-2-stats-benachrichtigungen.png) |

Die Screenshots sind Programmvorschauen mit **fiktiven Charakter- und Wertebeispielen**. Ausrüstung und Itemnamen dienen der Gestaltungsvorschau und zeigen keinen aktuellen Live-Stand eines Spielers.

## Funktionen

- Optionales DPS-Meter-Fenster im BB-AION-Design. Spielpakete und Kämpfe werden lokal verarbeitet und gespeichert. Kein Konto und keine Kampf-Uploads. Das Fenster lässt sich über die DPS-Meter-Steuerung auf dem Hauptbildschirm öffnen und startet nie automatisch mit der Windows-App.
- Kampfbericht im DPS-Meter: Übersicht mit Auffälligkeiten, Skills, Verlauf und Buffs, Tode mit den letzten Treffern davor, Vergleich mit früheren Kämpfen oder Mitspielern. Jeder Abschnitt des Kampfes lässt sich einzeln auswerten.
- Hilfe in den DPS-Einstellungen: Erklärung neben jeder Einstellung, Suche und Antworten auf häufige Fragen.
- Pet-Radar als eigenes Overlay: passende Monster in der Nähe, Entwicklungsstufe und fehlende Seelen je Pet. Ein Klick zeigt die Spawnpunkte auf der Karte. Benötigt das laufende DPS-Meter.
- Pet-Radar zeigt keine Entfernungs- oder Richtungswerte mehr an. Sortierung nach fehlenden Seelen oder Fortschritt.
- Pet-Karte mit den echten Gebietskarten, Spawnpunkten und eigener Position, ohne Internet nutzbar. Pet-Bilder kommen vom Bildserver von NCSOFT und lassen sich abschalten.
- Pet-Sammlung mit Suche, Filtern, Fundorten, Favoriten und Farmzielen, lokal gespeichert und nach Server und Konto getrennt.
- Favoriten-Alarm im Pet-Radar mit einstellbarem Ton, sobald ein Monster eines unfertigen Favoriten in der Nähe ist.
- „Was lohnt sich jetzt?“ zeigt je Gebiet die Pets mit dem kürzesten Weg zur nächsten Stufe.
- Die Profilhistorie bleibt vollständig erhalten. Die letzten 30 Tage werden detailliert gespeichert, ältere Tage mit jedem letzten Stand und Ausrüstungswechsel.
- Eigenständiger, verschiebbarer PvP-Tracker mit Sitzungs-Kills, Assists, Toden, erfassten Abyss-Punkten und letztem Todesrückblick.
- Optionaler Heilalarm im DPS-Meter, der Gruppen-HP nur bei erkanntem Kleriker anzeigt.
- OD-Energie unter dem Servernamen neben dem Ping ablesen. Der Wert in Klammern zeigt die aufgeladene Energie. Abgedunkelte Werte stammen aus dem letzten gespeicherten Stand des Charakters auf diesem Server. Über die Kampfzeit in der Fußleiste lässt sich die Anzeige ein- und ausschalten.
- DPS-Tracker direkt im eigenen Design anpassen: 15 eigenständige Designs auswählen (drei davon mit eigenen Figuren), die auch das Pet-Radar übernimmt, darunter das komplett rot gehaltene Karmesinrot-Design, ein lokales Hintergrundbild hinzufügen und den Bildausschnitt per Ziehen, Zoom und Drehung einstellen. Bilder gelten wahlweise für alle Charaktere oder nur den ausgewählten Charakter und werden nie hochgeladen.
- Ohne ausgewählten Charakter zeigt der Tracker einen neutralen Wartezustand statt eines fremden oder beispielhaften Charakters.
- Nach 1 Minute 30 Sekunden ohne Kampfaktivität werden die sichtbaren Daten des letzten Kampfes geleert. Der Kampf bleibt in der lokalen Historie gespeichert.
- Bei unterstützten Bossen Enrage-Countdown, HP-basierte Siegzeitschätzung und Zeitpuffer im DPS-Meter verfolgen. Die Anzeige wird anhand bekannter Boss- und Schwierigkeits-IDs gewählt und passt sich allen Themes an. Nicht verfügbare Timer bleiben als unbekannt gekennzeichnet.
- Das DPS-Meter breiter ziehen, ohne dass es über den verfügbaren Bildschirmbereich hinausragt.

- Mehrere Charakterprofile mit Region und optionalem Server speichern
- Gespeicherte Profile über einen Bestätigungsdialog im BB-AION-Design statt über das native Windows-Fenster löschen
- Speicherbegrenzten Cache für Charakter- und Itembilder verwenden und unnötige Hintergrunddarstellung verborgener Fenster reduzieren
- Profilabfragen laufen über eine gemeinsame Warteschlange nacheinander, damit mehrere gespeicherte Charaktere nicht gleichzeitig Anfragen auslösen
- Verlaufs-, Vergleichs-, Charakterübersichts- und Arbeitsbereich werden erst bei Bedarf gerendert; identische Daten lösen keine vollständige Neudarstellung aus
- Alle gespeicherten Charaktere in einem eigenen Bereich mit Kampfkraft, Item-Level, Klassenangabe, letztem Abruf und Datenfrische überblicken; Profile einzeln oder nacheinander gemeinsam aktualisieren
- Charaktere serverbezogen über die offizielle Server-ID suchen; weitere Trefferseiten werden bei Bedarf berücksichtigt
- Kampfkraft, Item-Level, Klasse, Level und öffentliches Profilbild anzeigen
- Aktuell ausgerüstete Items mit Spiel-Icons, Verstärkungsstufe und Seltenheit im Dashboard ansehen
- Ausgerüstete Arkana in einem eigenen Bereich nach Slot anzeigen; Grau, Grün, Blau und Gold anhand der gelieferten Itemrarität farblich kennzeichnen. Unbekannte Grade bleiben ausdrücklich unklassifiziert.
- Ausrüstung direkt durchsuchen, nach Seltenheit filtern und nach Platz, Item-Level, Seltenheit oder Name sortieren
- Item anklicken, um die vom öffentlichen Profil gelieferten Werte, Zusatzeffekte und Steine aufzurufen
- Seelenbindungen automatisch anhand der erkannten Klasse und des Ausrüstungsplatzes mit den 13 Slot-Prioritätsprofilen für 16 einzelne Ausrüstungsplätze vergleichen; Klassen-Passive für Rüstung sowie passende Skills für Ringe werden je Klasse angezeigt
- Tatsächlich gelieferte Seelenbindungswerte aus dem öffentlichen Itemdetail mit den Empfehlungen abgleichen; „Vorhanden“, „Teilweise“, „Fehlt“ und „Keine Daten“ unterscheiden die Ergebnisse
- Über den Hilfebutton in den Itemdetails erfahren, wie Prioritäten, Status, „und“-/„oder“-Ziele und Klassenunterschiede zu lesen sind
- Empfehlungen mit Datenstand und Quelle Wakayashi.gg anzeigen; Präzisions- und Krit-Prioritäten als raidabhängig kennzeichnen
- Separater Charakterverlauf mit Kampfkraft- und Item-Level-Diagramm, gespeicherten Änderungen und Ausrüstungsvergleich
- Über „Gestern“ und „Vor 7 Tagen“ direkt zu einem passenden gespeicherten Vergleichsstand springen
- Diagramm-Zeitraum auf 7 Tage, 30 Tage oder den gesamten gespeicherten Verlauf einstellen
- Zwei gespeicherte Charakterprofile mit Kampfkraft, Item-Level und gelieferter Ausrüstung direkt vergleichen
- Eigene Ausrüstungsziele und private Notizen pro Charakter speichern
- Charakterverlauf und Ausrüstung als gestaltete HTML-Datei direkt im Download-Ordner speichern, inklusive Itemicons und gelieferter Itemwerte sowie BB-AION-2-Stats-Logo und Website-Verweis im Footer
- Geänderte Charakterwerte und konkrete Ausrüstungswechsel mit Platz und Itemnamen als Hinweis im Programm sehen
- Datenfrische mit Alter des letzten erfolgreichen Abrufs anzeigen und Profilfehler mit konkreten nächsten Schritten erklären
- Vorübergehende Netzwerkfehler automatisch einmal erneut versuchen; den letzten erfolgreichen Abruf lokal behalten und bei Fehlern klar als gespeicherten Stand kennzeichnen
- Dashboard in den Einstellungen kompakter darstellen, Ausrüstung oder Eventbereich ausblenden und die Reihenfolge von Profil und Events anpassen
- Für jedes Profil ein kleines, verschiebbares und in der Größe anpassbares Kompaktfenster öffnen
- Das Charakterfenster als transparente OBS-Browser-Quelle mit Profilwerten und Eventtimern verwenden
- Eine separate DPS-Meter-OBS-Quelle im kompakten Rechteckformat verwenden. Sie übernimmt Kennzahl, Sortierung, Spielerlimit, Klassen-Icons und BB-AION-Design des Trackers.
- In den OBS-Einstellungen die aktive Quelle in Originalgröße ansehen und Profilbild, Name und Server, Werte sowie Eventtimer unabhängig schalten
- Deckkraft und Größe einstellen; Positionen werden gespeichert
- Shugo-Festival, Dimensionsüberfall und Abyss-Korridor mit eigenen Icons und sichtbaren Countdowns im Kompaktfenster anzeigen
- Eventmeldungen pro Event steuern und Ruhezeiten festlegen. Vorwarnungen für 5 Minuten, 1 Minute und 15 Sekunden vor dem geplanten Start konfigurieren und für jedes Event einen eigenen Ton wählen.
- Event-Popups auf einem Bildschirm positionieren, in der Größe anpassen und ihre Anzeigedauer einstellen. „Nicht stören“ lässt sich direkt über die Kopfleiste einschalten. Eine Vorschau öffnet sich über **Einstellungen → Ton → Popup testen**. Für die Anzeige über AION 2 den randlosen Fenstermodus verwenden.
- Beim geplanten Start von Shugo und Dimensionsüberfall die verbleibende Zeit für Anmeldung oder Beitritt direkt im Popup sehen
- Beim Start automatisch nach einer neueren Programmversion suchen; ein Vordergrunddialog bietet **Jetzt aktualisieren** oder **Später** und zeigt den Downloadfortschritt
- Desktopmeldungen mit einstellbarem Ton, Lautstärke oder eigener WAV-, MP3- oder OGG-Datei
- Beim ersten Programmstart eine kurze Einführung zu Profilen, Verlauf, Vergleich, Notizen und Updates erhalten
- Neun Oberflächensprachen für Dashboard, Kompaktfenster, OBS, Eventmeldungen und HTML-Berichte: Deutsch, Englisch, Französisch, Spanisch, Italienisch, Polnisch, brasilianisches Portugiesisch, Koreanisch und Japanisch
- Öffentliche Profil- und Ausrüstungsnamen auf Deutsch oder Englisch anzeigen. Für die sieben neuen Oberflächensprachen nutzt die App englische Profildaten.
- GitHub-Projekt und Website in den Einstellungen öffnen; dort auch manuell auf GitHub nach Updates suchen
- Profilregion auswählen; Eventzeiten folgen dem hinterlegten Zeitplan
- Event-Countdowns im Hauptfenster nach Start und Ende automatisch auf den nächsten Termin umstellen

## Installation

### 1. Windows-App installieren

1. Lade den [Windows-Installer für BB-Aion 2 Stats 2.1.4](https://github.com/Al4st0r12/bb-aion-2-stats/releases/download/v2.1.4/BB-AION-2-Stats-Setup-2.1.4.exe) herunter. Der Link startet den Download direkt. Du brauchst weder ein GitHub-Konto noch Programmierwerkzeuge.
2. Öffne im Ordner **Downloads** die Datei **BB-AION-2-Stats-Setup-2.1.4.exe**. Windows kann einen unbekannten Herausgeber anzeigen, da der Installer unsigniert ist. Prüfe vor dem Fortfahren, ob die Datei aus dem oben verlinkten GitHub-Release stammt.
3. Wähle den Installationsordner oder übernimm den Vorschlag. Schließe die Installation ab und öffne **BB-AION 2 Stats** über das Startmenü.

### 2. Dein erstes Profil laden

1. Gib den Charakternamen ein, wähle die Region und trage den Server ein, damit die App gleichnamige Charaktere unterscheiden kann.
2. Klicke auf **Profil laden**. Sobald das öffentliche Profil verfügbar ist, siehst du Kampfkraft, Item-Level und Ausrüstung.
3. Über das Fenstersymbol neben dem gespeicherten Profil öffnest du das Kompaktfenster. Am Zahnrad stellst du Größe und Deckkraft ein.

Wenn du nur Profile und Event-Timer nutzen möchtest, bist du fertig.

### 3. Npcap für das DPS-Meter einrichten

Das DPS-Meter benötigt den Windows-Treiber Npcap, um den Netzwerkverkehr von AION 2 lokal auszuwerten. Wenn Npcap bereits funktioniert, kannst du direkt zu Schritt 4 gehen.

1. Öffne den [offiziellen Downloadbereich von Npcap](https://npcap.com/#download).
2. Wähle **Npcap … installer** für Windows. Die Versionsnummer kann sich ändern. Das separat angebotene SDK ist für Entwickler gedacht.
3. Öffne die heruntergeladene Npcap-EXE, bestätige die Windows-Abfrage für die Treiberinstallation und folge dem Installationsassistenten. Starte Windows neu, falls der Installer dich dazu auffordert.

### 4. Die erste Messung starten

1. Klicke auf dem Hauptbildschirm von BB-Aion 2 Stats auf **DPS-Meter starten**. Der Tracker öffnet sich in einem eigenen Fenster.
2. Melde dich in AION 2 mit deinem Charakter an. Falls du schon im Spiel bist und der Tracker noch wartet, wechsle das Gebiet oder melde dich erneut mit dem Charakter an.
3. Prüfe den Namen und Server im Tracker. Sobald das Spiel die OD-Energie übermittelt, erscheint sie unter dem Servernamen. Ein abgedunkelter Wert ist der zuletzt gespeicherte Stand.
4. Greife einen Gegner an. Im Tracker sollten jetzt Spieler und Schadenswerte erscheinen.

<details>
<summary>Was tun, wenn die Anzeige leer bleibt?</summary>

- **Npcap fehlt** – Prüfe unter Windows in **Einstellungen → Apps → Installierte Apps**, ob Npcap aufgeführt ist. Starte das DPS-Meter nach der Installation neu.
- **Das Profil ist geladen, aber der Tracker wartet** – Das Dashboard nutzt öffentliche Profildaten. Der Tracker erkennt den aktiven Charakter separat im Spiel. Starte ihn vor der Charakterauswahl.
- **Nur die OD-Energie fehlt** – Klicke unten im Tracker auf die Kampfzeit und prüfe, ob die Energieanzeige eingeschaltet ist. Warte anschließend auf eine Änderung der Energie oder melde dich erneut im Spiel an.

</details>

## OBS-Browser-Quelle

1. BB-AION 2 Stats geöffnet lassen oder im Infobereich weiterlaufen lassen.
2. **Einstellungen → OBS Browser-Quelle** öffnen, das gewünschte Profil auswählen und **OBS-Quelle aktivieren** wählen.
3. **URL kopieren** anklicken. In OBS unter **Quellen → + → Browser** eine Browser-Quelle erstellen und die URL einfügen.
4. Die in den Einstellungen angezeigte Breite und Höhe in den Browser-Quelleneigenschaften eintragen. Der Seitenhintergrund ist transparent; die sichtbare Karte bleibt auch dann auf diese Größe begrenzt, wenn die OBS-Leinwand größer ist. Damit auch der rote Auswahlrahmen in OBS genau passt, müssen die Quelleneigenschaften dieselben Maße haben.

Die Quelle stellt Kampfkraft, Item-Level, Profilbild und Shugo-, Dimensionsüberfall- und Abyss-Countdowns dar. Sie läuft über einen lokalen Webserver auf `127.0.0.1` und ist nur auf demselben PC erreichbar. Sie wird nicht über das Internet oder Netzwerk freigegeben. Die URL bleibt gleich; wechselst du das ausgewählte OBS-Profil in den App-Einstellungen, aktualisiert sich dieselbe Browser-Quelle automatisch.

### DPS-Meter als eigene OBS-Quelle

1. In **Einstellungen → OBS Browser-Quelle** die DPS-Meter-Quelle einschalten und die **DPS-Meter Browser-URL** kopieren.
2. In OBS unter **Quellen → + → Browser** eine separate Browser-Quelle anlegen und diese URL einfügen.
3. Die Breite und Höhe auf **460 × 260 px** einstellen.

Die DPS-Quelle zeigt den laufenden Kampf und übernimmt die im allgemeinen Tracker ausgewählte Kennzahl, Sortierung, Spielerbegrenzung und BB-AION-Farbwelt. Ein selbst gewähltes Hintergrundbild wird samt Ausschnitt, Zoom, Drehung und Deckkraft synchronisiert. Die Charakter- und DPS-Meter-Quelle sind zwei getrennte OBS-Quellen. Beide arbeiten lokal, während BB-AION 2 Stats geöffnet ist oder im Infobereich weiterläuft.

Das Programm benötigt weder das Stream Deck noch das Elgato Plugin. Windows kann beim Installer auf einen nicht signierten Herausgeber hinweisen, da für dieses Open-Source-Projekt derzeit kein Code-Signing-Zertifikat verwendet wird.

Das installierte Programm prüft beim Start, ob eine neuere Veröffentlichung verfügbar ist. Ist ein Update da, erscheint ein Dialog im Vordergrund: Du kannst es jetzt herunterladen oder später weitermachen. Während des Downloads bleibt der Fortschritt sichtbar; zum Installieren wird das Programm neu gestartet. Du kannst weiterhin über den Versionshinweis oben rechts in den Einstellungen manuell auf GitHub prüfen. Profile, Ziele, Notizen, Verlauf und Einstellungen bleiben erhalten. Die portable Ausgabe bietet diese In-App-Aktualisierung nicht.

Die Sprache kannst du jederzeit in **Einstellungen → Sprache** umstellen. Öffentliche Itemnamen und Profilangaben werden in der ausgewählten Sprache angefragt, wenn die AION-2-Profilschnittstelle die Übersetzung bereitstellt. Nicht verfügbare Übersetzungen werden unverändert aus der öffentlichen Antwort angezeigt.

Der HTML-Bericht ist eine einzelne, eigenständig lesbare Datei. Er enthält öffentliche Profilwerte, Ausrüstung und gespeicherte Verlaufsdaten. Private Charakternotizen und eigene Ausrüstungsziele werden nicht exportiert.

## Zeitplan und Daten

Charakterdaten und Ausrüstung werden aus öffentlichen AION-2-Profilinformationen gelesen. Einzelne Itemdetails werden erst beim Anklicken abgerufen. Die Seelenbindungsempfehlungen werden nach Klasse und Ausrüstungsplatz aus dem Guide von Wakayashi.gg (PvE, Datenstand 07.12.2026) gewählt. Die App vergleicht nur Seelenbindungszeilen, die der öffentliche Profildienst tatsächlich für das ausgewählte Item zurückliefert; fehlende Daten werden nicht als schlechte Bindung bewertet. Gürtel und Amulett sind laut Quelle feste Slots ohne neu rollbare Bindungen. Für Runen, Arkana und andere nicht vom Guide abgedeckte Plätze werden keine Werte geraten. Die Slot-Prioritäten sind laut Quelle im PvE grundsätzlich klassenübergreifend gleich; die Unterschiede nach Klasse betreffen vor allem Rüstungs-Passive und Ring-Skills. Die Profilauswahl, der letzte erfolgreiche Abruf und der Verlauf bleiben lokal auf diesem PC. Der Verlauf speichert einen Stand, wenn sich gelieferte Werte oder Ausrüstung ändern; identische Abrufe werden nicht erneut gespeichert. Das Programm liest weder den Spielprozess noch Kontozugangsdaten aus und erkennt nicht automatisch, welcher Charakter gerade im Spiel aktiv ist. Die öffentliche Profilschnittstelle ist nicht als stabile API dokumentiert; einzelne Details können fehlen oder sich ändern.

Die Event-Countdowns und Benachrichtigungen verwenden den eingebauten Zeitplan. Spontane Spieländerungen und Live-Ergebnisse werden nicht abgerufen; prüfe den tatsächlichen Eventstatus im Spiel.

## Quellcode und Build

Voraussetzung: Node.js 24 oder neuer. Für den DPS-Begleiter werden zusätzlich Rust mit MSVC-Toolchain und Npcap benötigt. Im Projektordner:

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

OBS-Webserver-Schnittstelle prüfen:

```powershell
npm run test:obs
```

Die Build-Dateien liegen im Ordner `release/`. Der Quellcode für Oberfläche, Datenabfrage und Event-Zeitplan liegt in `electron/` und `src/`. Der DPS-Begleiter-Quellcode befindet sich in `dps-engine/`.

## Stream-Deck-Plugin

Das Elgato Stream Deck Plugin ist ein **separates Projekt** und wird hier nicht mitinstalliert oder mitgeliefert: [AION 2 Stats Stream Deck Plugin](https://github.com/Al4st0r12/aion2-streamdeck-plugin).

## Lizenz, Herkunft und Spielinhalte

Der Projektquellcode steht unter **GNU GPL-3.0-only**. Der DPS-Begleiter enthält abgeleiteten Quellcode aus [A2Tools DPS Meter](https://github.com/taengu/A2Tools-DPS-Meter), Snapshot 2.1.44. Die GPL-Lizenz, der konkrete Quellstand und die BB-AION-Änderungen sind im Repository dokumentiert. Details zu A2Tools, Spielgrafiken, Schrift und weiteren Drittinhalten stehen in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) und `dps-engine/BB-AION-NOTICE.md`.

AION-2-Namen, Klassen- und Eventgrafiken gehören NCSOFT beziehungsweise den jeweiligen Rechteinhabern. Sie werden zur Kennzeichnung der Spielinhalte verwendet und sind nicht durch die GPL lizenziert. Das Elgato Stream-Deck-Plugin bleibt ein separates Projekt.
