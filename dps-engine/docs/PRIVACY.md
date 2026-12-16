# Datenschutz im lokalen DPS-Begleiter

Diese lokale Windows-Ausgabe wird mit `desktop,bb-public-profile` und ohne das optionale `online`-Cargo-Feature gebaut.

## Lokale Verarbeitung

Kampfpakete werden auf diesem PC ausgewertet. Kampfverläufe, Einstellungen und Tracker-Hintergründe werden lokal gespeichert. Das Bild für den Tracker wird nicht hochgeladen.

## Netzwerkzugriffe

Die A2Tools-Kontoanmeldung, Kampf-Uploads, Supporter- und Präsenzmeldungen, A2Tools-Updateprüfung sowie Cloud-Overlaydienste sind in diesem Build nicht enthalten.

Wenn die öffentliche Charakterklassen-Abfrage verwendet wird, sendet sie den eingegebenen Charakternamen, Server und die Region an die öffentlichen NC-Profile unter `api-search.plaync.com` und `aion2.plaync.com`. Diese Anfrage ist schreibgeschützt und verwendet keine Anmeldung. Spielgrafiken können vom offiziellen AION-2-CDN geladen werden.

## Herkunft und Lizenz

Der DPS-Kern basiert auf A2Tools DPS Meter 2.1.24 und bleibt unter GPL-3.0-only. Lizenz und Herkunft sind in `LICENSE` und `BB-AION-NOTICE.md` dokumentiert. Die optionalen Online-Quellmodule verbleiben im Quellbaum, werden mit dem lokalen Windows-Build jedoch nicht kompiliert.
