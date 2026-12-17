# Änderungsprotokoll

## 2.0.2 – Kompakte DPS-OBS-Quelle mit Tracker-Design

- DPS-Meter-OBS-Quelle auf ein kompaktes rechteckiges Format von 460 × 260 px verkleinert.
- Die Quelle zeigt die aktive Kennzahl und Sortierung des allgemeinen Trackers, das eingestellte Spielerlimit, den eigenen Charakter, Klassen-Icons, Kampfkraft oder Item-Level sowie freigeschaltete Zusatzwerte.
- Aktuelles BB-AION-Design einschließlich Farbwelt und eigenem Hintergrundbild übernommen. Bildausschnitt, Zoom, Drehung und Deckkraft werden ebenfalls auf die OBS-Quelle angewendet.
- Hintergrundbilder werden nur bei einer Änderung über den lokalen OBS-Server aktualisiert. Die OBS-Quelle bleibt lokal auf demselben PC.
- README, Änderungsprotokoll und Versionsangaben auf 2.0.2 aktualisiert.

## 2.0.1 – Karmesinrot-Design und Bildvorschau

- Eigenständiges, durchgehend rot gestaltetes Karmesinrot-Theme im BB-AION-Stil ergänzt. Rote Akzente, dunkle burgunderrote Flächen und dezente Goldkanten ziehen sich durch DPS-Anzeige, Einstellungsmenü, Kampfverlauf, Detailansichten und Vorschau.
- Theme-Auswahl in allen unterstützten Sprachen ergänzt.
- Bilddarstellung der Tracker-Vorschau verbessert. Das gewählte Bild bleibt vollständig sichtbar, während eine weich skalierte Hintergrundfüllung den restlichen Bereich abdeckt.
- README, Änderungsprotokoll und Versionsangaben auf 2.0.1 aktualisiert.

## 2.0.0 – DPS-Begleiter und Windows-App

- Optionalen DPS-Begleiter in die eigenständige Windows-App integriert. Start und Stopp erfolgen über den Hauptbildschirm, der Status und mögliche Startfehler werden dort angezeigt.
- DPS-Ansicht und Einstellungsbereich im BB-AION-Design überarbeitet. Fünf eigenständige Tracker-Themes und lokal gespeicherte Hintergrundbilder ergänzt.
- Bildauswahl über den nativen Windows-Dateidialog repariert. Eigene Hintergründe lassen sich verschieben, zuschneiden, zoomen und drehen.
- Ohne ausgewählten Charakter bleibt der Tracker im neutralen Erkennungsstatus.
- Sichtbare Kampfdaten werden 1 Minute 30 Sekunden nach Ende der Aktivität geleert. Kämpfe bleiben davor in der lokalen Historie gespeichert.
- DPS-Erfassung und Kampfverlauf bleiben auf diesem PC. Der Windows-Build enthält keine A2Tools-Konten, Kampf-Uploads oder Online-Updateprüfung.
- Brawler als AION-2-Klasse mit Klassenicon ergänzt.
- GPL-3.0-only als Projektlizenz festgelegt. A2Tools-Herkunft, Quellstand, Lizenz und Änderungen sind in den Hinweisen dokumentiert.
- GitHub-Release mit Windows-Installer, Update-Metadaten, README und diesem Änderungsprotokoll.
## 1.8.1 – Verständlichere Seelenbindungsanzeige

- Status in den Itemdetails klarer beschriftet: „Vorhanden“, „Teilweise“, „Fehlt“ und „Keine Daten“.
- Kontextbezogenen Hilfebutton ergänzt. Er erklärt die Prioritäten, „und“-/„oder“-Ziele, Statusfarben und den Unterschied zwischen fehlenden Itemwerten und fehlenden Profildaten.
- Hilfe erläutert den PvE-Geltungsbereich, raidabhängige Präzisions- und Krit-Caps sowie die klassenbezogenen Unterschiede bei Passiven und Ring-Skills.

## 1.8.0 – Klassenbezogene Seelenbindungen

- Seelenbindungsempfehlungen für alle acht AION-2-Klassen und 13 Slot-Prioritätsprofile für 16 einzelne Ausrüstungsplätze ergänzt.
- Klasse wird automatisch aus dem öffentlichen Charakterprofil übernommen; Haupt- und Nebenhand, Rüstung, Umhang, Ohrringe, Halskette, Ringe und Armbänder werden ihrem passenden Guide-Slot zugeordnet.
- Klassen-Passive für Rüstung sowie klassenbezogene Ring-Skills auf Ziel-Level 20 und 16 werden aus dem Klassen-Guide angezeigt.
- Vom Profildienst gelieferte Zusatzeffekte und Ring-Skills werden beim Öffnen eines Items mit der Empfehlung verglichen. Fehlende Profildaten bleiben als „nicht auslesbar“ markiert.
- Gürtel und Amulett werden als feste Slots ohne neu rollbare Bindung erkannt. Unbekannte Klassen und nicht abgedeckte Plätze werden nicht geraten; das Dashboard weist auf die Empfehlung in den Itemdetails hin.
- Mehrteilige Prio-1-Kombinationen werden als gemeinsame Ziele bewertet; ein nur teilweise vorhandener Zielwert wird separat ausgewiesen.
- Empfehlungen nennen Quelle, PvE-Geltungsbereich und Datenstand 07.12.2026; Präzision und Kritischer Treffer werden als raidabhängig gekennzeichnet.

## 1.7.9 – Sieben zusätzliche Sprachen

- Französisch, Spanisch, Italienisch, Polnisch, brasilianisches Portugiesisch, Koreanisch und Japanisch zur Sprachauswahl hinzugefügt.
- Dashboard, Kompaktfenster, OBS, Eventmeldungen und HTML-Berichte übernehmen die gewählte Sprache und deren Zahlen- und Datumsformate.
- Die sieben neuen Oberflächensprachen verwenden englische Charakter- und Itemtexte vom Profildienst.

## 1.7.8 – Charakterverlauf, Eventmeldungen und OBS

- Im Charakterverlauf springen „Gestern“ und „Vor 7 Tagen“ zum letzten gespeicherten Stand bis zum Ende des jeweiligen Tages. Ausrüstungsänderungen, Kampfkraft und Item-Level werden mit dem aktuellen gespeicherten Stand verglichen.
- Beim geplanten Start von Shugo und Dimensionsüberfall zeigen die Popups die verbleibende Zeit für Anmeldung oder Beitritt.
- Die aktive OBS-Quelle lässt sich in Originalgröße in den Einstellungen ansehen. Profilbild, Name und Server, Werte sowie die einzelnen Eventtimer lassen sich unabhängig schalten. Die URL bleibt gleich.

## 1.7.7 – Gezielte Profilaktualisierung und Darstellung

- Mehrere gespeicherte Charaktere werden über eine gemeinsame Warteschlange nacheinander aktualisiert; gleichzeitige Abrufspitzen und doppelte Startabfragen werden vermieden.
- Charakterübersicht, Verlauf, Vergleich und Profil-Arbeitsbereich werden erst aufgebaut, wenn der jeweilige Bereich geöffnet ist.
- Identische Profildaten lösen keine vollständige Neudarstellung der Werte und Ausrüstung aus.
- Bei der Sprachaktualisierung wird der aktive Charakter nur dann als bereits aktualisiert behandelt, wenn dessen Daten tatsächlich neu geladen wurden.

## 1.7.6 – Speicherschonendes Hintergrundverhalten

- Begrenzt den Cache für Charakter- und Itembilder auf geschätzt 24 MiB und höchstens 48 Bilder; abgelaufene Einträge werden entfernt.
- Drosselt die Darstellung von Hauptfenster und Kompaktfenster, wenn sie verborgen sind, statt sie im Hintergrund fortlaufend mit voller Bildrate zu rendern.
- Pausiert reine Anzeige-Timer für Event-Countdowns und Datenfrische bei verborgenen Fenstern. Profilaktualisierungen und Eventbenachrichtigungen laufen weiter.

## 1.7.5 – Profil-Dialog-Hotfix

- Die Windows-Standardabfrage beim Löschen eines gespeicherten Profils durch einen Dialog im BB-AION-2-Stats-Design ersetzt.
- Der Dialog zeigt den Profilnamen, erklärt, dass das Profil lokal von diesem PC entfernt wird, und bietet klar beschriftete Aktionen zum Abbrechen oder Löschen.
- Escape schließt den Dialog ohne zu löschen; die Bestätigung ist per Tastatur und Maus bedienbar.

## 1.7.4 – Eventsteuerung, Erinnerungen und Charakterübersicht

- Event-Popups lassen sich auf einem gewählten Bildschirm positionieren, in der Größe anpassen und 4 bis 15 Sekunden anzeigen.
- „Nicht stören“ direkt über die Kopfleiste oder die Einstellungen aktivieren. Popups und Töne werden unterdrückt.
- Vorwarnungen für Shugo, Dimensionsüberfall und Abyss-Korridor 5 Minuten, 1 Minute und 15 Sekunden vor dem geplanten Start ein- oder ausschalten.
- Für jedes Event einen eigenen Signalton festlegen oder den Standardton verwenden.
- Neue Charakterübersicht mit Kampfkraft, Item-Level, Klassenangabe, letztem Abruf und Datenfrische; einzelne oder alle Profile manuell aktualisieren.
- Änderungsmeldungen nennen nun die geänderten Ausrüstungsplätze und Itemnamen.

## 1.7.3 – Schrift, Kompaktansicht und Event-Popups

- Inter als lokale Schrift für Dashboard, Kompaktfenster, OBS und Eventmeldungen eingebunden.
- Dashboard mit kürzerer Kopfzeile, ruhigeren Beschriftungen und klarer hervorgehobenen Werten. Die Timer behalten beim Wechsel der Ziffern ihre Breite.
- Eventmeldungen als eigenes Popup mit Event-Icon und ausgewähltem Ton. Es erscheint oben rechts, auch wenn die App im Infobereich läuft, und lässt die Spieleingabe beim Spiel.
- Vorschau des Popups in den Einstellungen hinzugefügt. Eventauswahl und Ruhezeiten gelten weiterhin für automatische Meldungen.

## 1.7.1 – OBS-Overlay-Hotfix

- OBS-Übersetzungsmodul über den lokalen Server ausliefern; dadurch startet das Overlay-Skript wieder und Profilwerte sowie Timer werden geladen.
- OBS-Karte auf die gespeicherte Größe des Kompaktfensters begrenzen, auch wenn die Browser-Quelle in OBS größer eingestellt ist.
- Kopfzeile und Bedienelemente optisch an das Desktop-Kompaktfenster angeglichen; OBS-Größe in den Einstellungen ausdrücklich anzeigen.
- Bei fehlender Verbindung einen verständlichen Status anstelle von „Verbindung wird hergestellt“ dauerhaft anzeigen.
- OBS-Tests um Modulroute, Overlay-Größe und Kopfzeilen-Steuerelemente erweitern.

## 1.7.0 – OBS-Browser-Quelle

- Das Charakterfenster lässt sich als transparente OBS-Browser-Quelle mit Profilbild, Kampfkraft, Item-Level und Event-Countdowns nutzen.
- In den Einstellungen ein Profil auswählen, die Quelle aktivieren und die lokale URL direkt kopieren.
- Den lokalen OBS-Webserver auf `127.0.0.1` beschränkt; er gibt nur öffentliche Profilwerte und Eventzeiten aus und filtert private Notizen, Ziele und Verlauf heraus.
- README um Einrichtungsschritte für OBS ergänzt.
- Automatisierte Schnittstellentests für Antwortdaten, Datenschutzfilter, lokale Dateien, deaktivierte Quelle und HTTP-Methoden ergänzt.

## 1.6.0 – Arkana-Seltenheit

- Ausgerüstete Arkana erhalten einen eigenen, nach Kartenplatz sortierten Bereich im Ausrüstungsabschnitt.
- Jede Karte zeigt die vom öffentlichen AION-2-Profil gelieferten Seltenheitsdaten mit passendem Farbrand und Farbanzeige: Rare grün, Epic/Legend blau, Unique gold und Common grau.
- Die Karten bleiben anklickbar, damit die verfügbaren Itemdetails weiterhin geöffnet werden können.
- Fehlt ein Seltenheitsgrad oder ist er nicht zugeordnet, kennzeichnet die App ihn als unbekannt, statt eine Farbe zu erraten.

## 1.5.2 – Eventtimer-Hotfix

- Event-Countdowns im Hauptfenster laden den Zeitplan neu, sobald der angezeigte Start- oder Endzeitpunkt erreicht ist.
- Shugo-, Dimensionsüberfall- und Abyss-Timer springen danach auf den nächsten berechneten Termin, statt bei 00:00 stehenzubleiben.
- Bei einem Berechnungsfehler wird der Zeitplan nach kurzer Pause erneut geladen, ohne die Abfrage jede Sekunde zu wiederholen.

## 1.5.1 – Charaktersuche-Hotfix

- Behebt die Suche nach Charakteren, deren Server im globalen Suchergebnis nicht unter den ersten Treffern lag.
- Löst die offizielle Server-ID auf und fragt Charaktere gezielt auf dem gewählten Server ab.
- Lädt bei Bedarf weitere Suchseiten und zeigt bei einem abweichenden Server weiterhin passende Trefferhinweise an.

## 1.5.0 – Ausrüstungsfilter, Ruhezeiten und Update-Auswahl

- Ausrüstung im Dashboard durchsuchen und nach Seltenheit filtern; Sortierung nach Ausrüstungsplatz, Item-Level, Seltenheit oder Name ergänzt.
- HTML-Bericht um Item-Level sowie gelieferte Grundwerte, Zusatzeffekte, Steine und Fähigkeiten erweitert. Wenn der Profildienst Details nicht liefert, wird das im Bericht ausgewiesen.
- Charaktervergleich erweitert: Klasse und Level werden zusätzlich zu Server, Region, Kampfkraft, Item-Level und Ausrüstungsunterschieden angezeigt.
- Dashboard-Einstellungen ergänzt: Kompaktansicht, Ausrüstung und Eventbereich ein- oder ausblenden und Profil- oder Eventbereich zuerst anzeigen.
- Ruhezeiten für Eventmeldungen hinzugefügt. Währenddessen bleiben die Timer sichtbar; Desktopmeldung und Ton werden unterdrückt.
- Vorübergehende Netzwerk- und Serverfehler lösen einen erneuten Abrufversuch aus; der lokal gespeicherte letzte erfolgreiche Stand bleibt verfügbar.
- Gespeicherte Daten bei Abruffehlern im Dashboard klarer gekennzeichnet und die Ursache im Hinweis verständlicher benannt.
- Wenn beim Programmstart ein Update verfügbar ist, erscheint ein Dialog im Vordergrund mit „Jetzt aktualisieren“ und „Später“ sowie sichtbarem Downloadfortschritt.

## 1.4.2 – HTML-Export-Hotfix

- Behebt den Fehler „Der HTML-Bericht ist ungültig oder zu groß“, wenn Ausrüstungsicons den Bericht unnötig aufblähen.
- Verkleinert eingebettete Itemicons für den Bericht, während sie im Dashboard unverändert bleiben.
- Speichert exportierte Berichte ohne zusätzlichen Speicherdialog automatisch mit eindeutigem Dateinamen im Download-Ordner.

## 1.4.1 – Diagramm-Hotfix

- Fehler im Charakterverlauf behoben, durch den die Wertekurve als schwarze Fläche statt als Linie erschien.
- Wertekurve, Datenpunkte, Skalenbeschriftungen und Gitternetz im dunklen AION-Design klarer und kontrastreicher dargestellt.
- Dieselbe korrigierte Kurve wird auch in exportierten HTML-Berichten verwendet.

## 1.4.0 – Deutsch und Englisch

- Programmsprache in den Einstellungen zwischen Deutsch und Englisch umschalten; die Auswahl wird auf diesem PC gespeichert.
- Hauptfenster, Kompaktfenster, Hinweise, Dialoge, Ereignistexte und HTML-Berichte an die ausgewählte Sprache anpassen.
- Öffentliche AION-2-Profil- und Ausrüstungsabfragen mit deutscher oder englischer API-Sprache ausführen, sofern der Profildienst die Übersetzung liefert.
- Gespeicherte Profile nach einem Sprachwechsel erneut abrufen, ohne dabei künstliche Verlaufseinträge für geänderte Itemnamen zu erzeugen.
- Bestehende Profileinstellungen und Verläufe aus Version 1.3.0 bleiben erhalten; die Standardsprache bleibt Deutsch.

## 1.3.0 – Charaktervergleich, Ziele und HTML-Berichte

- Gespeicherte Charakterprofile direkt vergleichen: Kampfkraft, Item-Level und gelieferte Ausrüstung werden nebeneinander dargestellt.
- Pro Charakter eigene Ausrüstungsziele mit Erledigt-Status und private Notizen lokal speichern.
- Charakterverlauf als gestaltete, eigenständige HTML-Datei exportieren; mit App-Farben, BB-AION-2-Stats-Logo unten links und Website-Verweis im Footer. Private Notizen und Ziele werden nicht in den Bericht übernommen.
- Diagrammzeitraum zwischen 7 Tagen, 30 Tagen und dem gesamten Verlauf umschalten; Datenpunkte zeigen beim Überfahren Zeitpunkt und Wert.
- Ausrüstungsveränderungen im Verlauf mit „Neu“, „Entfernt“, „Ausgetauscht“ und „Werte geändert“ kenntlich machen.
- Alter des letzten erfolgreichen Abrufs und veraltete Daten sichtbarer anzeigen; häufige Abruffehler nennen passende nächste Schritte.
- Einstellungen um direkte Links zum GitHub-Projekt und zur Website sowie eine gut sichtbare manuelle GitHub-Updateprüfung ergänzt.
- Einmalige Einführung beim ersten Start hinzugefügt; über die Einstellungen erneut aufrufbar.
- Oberfläche für kleine Fensterbreiten und Tastaturbedienung verbessert.

## 1.2.0 – Charakterverlauf und In-App-Updates

- Eigenen Bereich für Kampfkraft- und Item-Level-Verlauf ergänzt.
- Tatsächliche Änderungen an Profilwerten und gelieferter Ausrüstung lokal speichern und in der Zeitachse anzeigen.
- Ausrüstung zwischen zwei gespeicherten Profilständen vergleichen und geänderte Werte im Programm melden.
- Beim Programmstart die veröffentlichte Version prüfen und verfügbare Updates im Programm herunterladen und installieren.
- GitHub-Release-Pipeline um Update-Metadaten und Blockmap für den Installer ergänzt.

## 1.1.0 – Ausrüstungsansicht

- Aktuell ausgerüstete Items mit Spiel-Icons, Ausrüstungsplatz, Seltenheit und Verstärkungsstufe direkt unter den Charakterwerten anzeigen.
- Itemdetails bei Bedarf öffnen: Grundwerte, Zusatzeffekte, eingesetzte Steine und Itemfähigkeiten, sofern vom öffentlichen Profil geliefert.
- Ausrüstungsplätze für die deutsche Oberfläche benennen und die Dashboard-Vorschau aktualisieren.

## 1.0.0 – Erste öffentliche Version

- Eigenständige Windows-Anwendung, getrennt vom Elgato Stream Deck Plugin.
- Mehrere Charakterprofile mit öffentlicher Profilabfrage, automatischer Aktualisierung und lokalem letzten Stand.
- Kampfkraft, Item-Level, Klasse, Level und Profilbild im Dashboard.
- Verschiebbares, größenverstellbares Kompaktfenster mit Deckkraftregler und dauerhaft sichtbaren Timern für Shugo, Dimensionsüberfall und Abyss-Korridor.
- Eventmeldungen mit einstellbarer Lautstärke und wählbarem oder eigenem Signalton.
- Deutsche Installations- und Build-Anleitung sowie Screenshots der Programmoberfläche.
