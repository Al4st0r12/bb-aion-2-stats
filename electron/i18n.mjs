import { translations } from "./translations.mjs";
import { petTranslations } from "./pet-translations.mjs";

const english = {
  // Pet tracker
  "Im Besitz": "Owned",
  "Noch nicht freigeschaltet": "Not unlocked yet",
  "Pet-Radar": "Pet radar",
  "Pet-Sammlung": "Pet collection",
  "Pet-Radar anzeigen": "Show pet radar",
  "Was lohnt sich jetzt?": "What is worth it now?",
  "Am schnellsten fertig: wenige fehlende Seelen, viele Spawns.": "Quickest to finish: few souls missing, many spawns.",
  "noch {count} Seele": "{count} soul left",
  "noch {count} Seelen": "{count} souls left",
  "Alarm, wenn ein Favorit in der Nähe ist": "Alert when a favorite is nearby",
  "{name} ist in der Nähe: {monster}": "{name} is nearby: {monster}",
  "Weitere Pets des Gebiets im Radar anzeigen": "Show more pets of the area in the radar",
  "Pet-Bilder von NCSOFT laden": "Load pet pictures from NCSOFT",
  "Weitere Pets in diesem Gebiet ({count})": "More pets in this area ({count})",
  "und {count} weiter entfernte": "and {count} further away",
  "Fundorte auf der Karte zeigen": "Show where to find it on the map",
  "Karte schließen": "Close map",
  "Vergrößern": "Zoom in",
  "Verkleinern": "Zoom out",
  "Spawnpunkte anzeigen": "Show spawns",
  "Du": "You",
  "Deine Position": "Your position",
  "Deine geschätzte Position": "Your estimated position",
  "Bekannter Spawnpunkt": "Known spawn",
  "Hier hast du das Monster schon gesehen": "You have already seen the monster here",
  "{count} m von dir entfernt": "{count} m from you",
  "Du (ungefähr)": "You (roughly)",
  "Dieses Pet gibt es in der Instanz {name}. Für Instanzen gibt es keine Karte.": "This pet is found in the instance {name}. There is no map for instances.",
  "Pet-Radar einschalten": "Turn on pet radar",
  "Pet-Radar ausschalten": "Turn off pet radar",
  "Klicks durch das Pet-Radar lassen": "Let clicks pass through the pet radar",
  "Position fixieren": "Lock position",
  "UNVOLLSTÄNDIG": "INCOMPLETE",
  "VOLLSTÄNDIG": "COMPLETE",
  "UNBEKANNT": "UNKNOWN",
  "DPS-Meter läuft nicht. Starte es im Hauptprogramm, damit das Radar Daten erhält.": "The DPS meter is not running. Start it in the main program so the radar gets data.",
  "Warte auf deine Pet-Liste vom Spiel. Sie kommt beim Einloggen oder Gebietswechsel.": "Waiting for your pet list from the game. It arrives when you log in or change zones.",
  "Fortschritt noch nicht bekannt": "Progress not known yet",
  "Stufe {level} · Maximum erreicht": "Level {level} · maximum reached",
  "noch {next} bis Stufe {level} · {max} bis Max.": "{next} to level {level} · {max} to max",
  "Favorit lösen": "Unpin favorite",
  "Als Favorit anheften": "Pin as favorite",
  "N": "N",
  "NO": "NE",
  "O": "E",
  "SO": "SE",
  "S": "S",
  "SW": "SW",
  "W": "W",
  "NW": "NW",
  "{name} freigeschaltet": "{name} unlocked",
  "{name} hat die höchste Stufe erreicht": "{name} reached the highest level",
  "{name} ist jetzt Stufe {level}": "{name} is now level {level}",
  "Die Einstellung konnte nicht gespeichert werden.": "The setting could not be saved.",
  "Noch keine Pet-Daten. Starte das DPS-Meter und logge dich ein oder wechsle das Gebiet: Das Spiel schickt dann deine ganze Pet-Liste.": "No pet data yet. Start the DPS meter and log in or change zones: the game then sends your whole pet list.",
  "Live · abgeglichen am {date} · Server {server} · {names}": "Live · synced {date} · server {server} · {names}",
  "Gespeicherter Stand vom {date} · Server {server} · {names}": "Saved data from {date} · server {server} · {names}",
  "Freigeschaltet": "Unlocked",
  "{count} fehlen noch": "{count} still missing",
  "Vollständig entwickelt": "Fully developed",
  "Stufe 3 erreicht": "Level 3 reached",
  "Seelen": "Souls",
  "{done} von {total}": "{done} of {total}",
  "{count} Seelen": "{count} souls",
  "{count} pro Stunde": "{count} per hour",
  "{count} Min. aktiv": "{count} min active",
  "{count} Stufenaufstiege": "{count} level-ups",
  "{count} neu freigeschaltet": "{count} newly unlocked",
  "Noch keine Seelen in dieser Session.": "No souls in this session yet.",
  "Alle Familien": "All families",
  "Alle Gebiete": "All zones",
  "Nicht vorhanden · braucht keine Seelen": "Not owned · takes no souls",
  "Maximum erreicht": "Maximum reached",
  "{souls}/{need} Seelen · noch {next} bis Stufe {level} · {max} bis Max.": "{souls}/{need} souls · {next} to level {level} · {max} to max",
  "Ziel Stufe {level} erreicht": "Goal level {level} reached",
  "Ziel: Stufe {level}": "Goal: level {level}",
  "Ziel: Stufe {level} · noch {count} Seelen": "Goal: level {level} · {count} souls left",
  "Farmziel": "Farming goal",
  "Kein Ziel": "No goal",
  "Freischalten": "Unlock",
  "Stufe 1": "Level 1",
  "Stufe 2": "Level 2",
  "Stufe 3 (Maximum)": "Level 3 (maximum)",
  "Stufe {level}": "Level {level}",
  "Fundorte": "Where to find it",
  "Chance {chance}": "{chance} chance",
  "{count} Spawns": "{count} spawns",
  "Besonderes Pet. Zur Herkunft liegen keine gesicherten Daten vor.": "Special pet. There is no confirmed data on where it comes from.",
  "Fällt bei keinem Monster. Seelen nur aus Pet-Seelen-Truhen.": "No monster drops it. Souls only come from pet soul chests.",
  "Zur Herkunft liegen keine gesicherten Daten vor.": "There is no confirmed data on where it comes from.",
  "Truhe: {name}": "Chest: {name}",
  "{shown} von {total} Pets": "{shown} of {total} pets",
  "Die Pet-Sammlung ist nicht verfügbar.": "The pet collection is not available.",
  "Katalog: {name}, {license}, Stand {date}. Spieldaten © NCSOFT.": "Catalog: {name}, {license}, as of {date}. Game data © NCSOFT.",
  "Pet-Daten werden geladen.": "Loading pet data.",
  "Farming-Session": "Farming session",
  "Session neu starten": "Restart session",
  "Pet-Radar anpassen": "Customize pet radar",
  "Schriftgröße": "Font size",
  "Zeilenhöhe": "Row height",
  "Nur anzeigen, wenn AION 2 im Vordergrund ist": "Show only while AION 2 is in front",
  "Vollständig entwickelte Pets ausblenden": "Hide fully developed pets",
  "Bei Stufenaufstiegen benachrichtigen": "Notify on level-ups",
  "Radar sortieren nach": "Sort radar by",
  "Entfernung": "Distance",
  "Fortschritt": "Progress",
  "Wenigste fehlende Seelen": "Fewest souls left",
  "Das Pet-Radar braucht das laufende DPS-Meter. Klickdurchlass lässt sich hier und über das Symbol im Infobereich wieder ausschalten.": "The pet radar needs the DPS meter running. You can turn click-through off again here or from the tray icon.",
  "Suche": "Search",
  "Pet oder Monster": "Pet or monster",
  "Familie": "Family",
  "Entwicklung": "Development",
  "Alle Stufen": "All levels",
  "Fehlende Pets": "Missing pets",
  "Unvollständig oder fehlend": "Incomplete or missing",
  "Favoriten": "Favorites",
  "Mit Farmziel": "With farming goal",
  "Gebiet": "Zone",
  "Name": "Name",
  "Keine Pets passen zu Suche oder Filtern.": "No pets match the search or filters.",
  "Weitere Pets anzeigen": "Show more pets",
  "Die Einstellungsdatei war beschädigt. {count} Profile wurden aus der Sicherung wiederhergestellt.": "The settings file was damaged. {count} profiles were restored from the backup.",
  "Die Einstellungsdatei war beschädigt und es gab keine Sicherung. Die alte Datei liegt als {file} im Programmdatenordner.": "The settings file was damaged and there was no backup. The old file is kept as {file} in the program data folder.",
  "Die Oberfläche folgt der gewählten Sprache. Profildaten und Itemnamen stehen auf Deutsch oder Englisch zur Verfügung.": "The interface uses the selected language. Profile data and item names are available in German or English.",
  "Sprache gespeichert.": "Language saved.",
  "gerade eben": "just now",
  "GRAU": "GRAY",
  "GRÜN": "GREEN",
  "BLAU": "BLUE",
  "GOLD": "GOLD",
  "Arkana": "Arcana",
  "{count} KARTE": "{count} CARD",
  "{count} KARTEN": "{count} CARDS",
  "Nächster Schritt:": "Next step:",
  "{count} T": "{count} d",
  "Gestern": "Yesterday",
  "Vor 7 Tagen": "7 days ago",
  "In OBS anzeigen": "Show in OBS",
  "Profilbild": "Profile picture",
  "Charakterwerte": "Character stats",
  "Charaktername und Server": "Character name and server",
  "Live-Vorschau in Originalgröße": "Live preview at actual size",
  "Aktiviere die OBS-Quelle, um die Live-Vorschau zu sehen.": "Enable the OBS source to see the live preview.",
  "Anmeldung · noch {time} laut Zeitplan": "Registration · {time} left (scheduled)",
  "Beitritt · noch {time} laut Zeitplan": "Entry · {time} left (scheduled)",
  "Anmeldung laut Zeitplan beendet": "Scheduled registration has closed",
  "Beitritt laut Zeitplan beendet": "Scheduled entry has closed",
  "Dein AION-Überblick": "Your AION overview",
  "AION 2 · Profil": "AION 2 · Profile",
  "Popup testen": "Test popup",
  "Das Popup erscheint oben rechts. Für die Anzeige über dem Spiel verwende randlosen Fenstermodus.": "The popup appears in the upper right. Use borderless windowed mode to see it over the game.",
  "Event beginnt": "Event starting",
  "Vorschau der Eventmeldung": "Event alert preview",
  "Diese Vorschau zeigt, wie ein Eventstart eingeblendet wird.": "This preview shows how an event alert will appear.",
  "Items suchen": "Search items",
  "Name oder Ausrüstungsplatz": "Name or equipment slot",
  "Seltenheit": "Rarity",
  "Alle Seltenheiten": "All rarities",
  "Sortieren": "Sort by",
  "Ausrüstungsplatz": "Equipment slot",
  "Filter zurücksetzen": "Reset filters",
  "Keine Items passen zu Suche oder Filtern.": "No items match the search or filters.",
  "ARKANA · AKTUELL AUSGERÜSTET": "ARCANA · CURRENTLY EQUIPPED",
  "Ausgerüstete Arkana": "Equipped Arcana",
  "Farben der Seltenheit": "Rarity colors",
  "Grün · Selten": "Green · Rare",
  "Blau · Episch": "Blue · Epic",
  "Gold · Einzigartig": "Gold · Unique",
  "Grau · Gewöhnlich": "Gray · Common",
  "Keine Arkana in den Profildaten gefunden.": "No Arcana found in the profile data.",
  "Keine Arkana passen zu Suche oder Filtern.": "No Arcana match the search or filters.",
  "Rarität unbekannt": "Rarity unknown",
  "Weitere aktuell ausgerüstete Items": "Other currently equipped items",
  "Itemwerte": "Item stats",
  "Keine Itemwerte vom Profildienst geliefert.": "No item stats were provided by the profile service.",
  "GESPEICHERTER STAND": "SAVED DATA",
  "Gespeicherter Stand": "Saved data",
  "Datenstand veraltet": "Data is stale",
  "Letzter Abruf": "Last fetch",
  "Der Abruf ist fehlgeschlagen. Angezeigt werden die lokal gespeicherten Werte des letzten erfolgreichen Abrufs. ": "The fetch failed. Showing the locally saved values from the last successful fetch. ",
  "Der erfolgreiche Abruf liegt länger als zwei Aktualisierungsintervalle zurück. ": "The last successful fetch is more than two refresh intervals old. ",
  "Letzter erfolgreicher Abruf: {date}. Automatische Aktualisierung: alle {minutes} Min.": "Last successful fetch: {date}. Automatic refresh every {minutes} min.",
  "Letzter erfolgreicher Abruf: {date}.": "Last successful fetch: {date}.",
  "Bericht und Itemwerte werden vorbereitet …": "Preparing report and item stats …",
  "Dashboard": "Dashboard",
  "DPS-Meter": "DPS meter",
  "DPS-Meter-Steuerung": "DPS meter controls",
  "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "AION 2 combat data stays local. Windows will request administrator approval when starting.",
  "Öffne das separate DPS-Fenster im BB-AION-Design. BB-AION startet es nicht automatisch.": "Open the separate DPS window in the BB-AION design. BB-AION does not start it automatically.",
  "DPS-Meter starten": "Start DPS meter",
  "DPS-Meter stoppen": "Stop DPS meter",
  "Status wird geprüft …": "Checking status …",
  "DPS-Meter läuft.": "DPS meter is running.",
  "DPS-Meter ist ausgeschaltet.": "DPS meter is off.",
  "DPS-Meter wird beendet …": "Stopping DPS meter …",
  "DPS-Meter wurde beendet.": "DPS meter has stopped.",
  "DPS-Meter konnte nicht gestoppt werden. Schließe es über sein eigenes Fenster.": "Could not stop the DPS meter. Close it from its own window.",
  "Das DPS-Meter reagiert nicht. Prüfe die Windows-Abfrage und den Status erneut.": "The DPS meter did not respond. Check the Windows prompt and try the status again.",
  "Der DPS-Meter-Prozess wurde nicht gefunden.": "The DPS meter process was not found.",
  "DPS-Meter-Status konnte nicht geprüft werden.": "Could not check the DPS meter status.",
  "Beim Start von BB-AION ausgeschaltet.": "Off when BB-AION starts.",
  "AION-2-Kampfdaten werden ausschließlich lokal auf diesem PC ausgewertet und gespeichert. Es wird kein Konto benötigt und es werden keine Kämpfe hochgeladen.": "AION 2 combat data is processed and stored only on this PC. No account is needed and fights are never uploaded.",
  "DPS-Meter wird gestartet …": "Starting DPS meter …",
  "DPS-Meter wurde separat gestartet.": "DPS meter was started separately.",
  "DPS-Meter wird mit Administratorrechten geöffnet.": "Opening DPS meter with administrator rights.",
  "Der lokale DPS-Meter-Build fehlt noch.": "The local DPS meter build is missing.",
  "Der DPS-Meter-Begleiter ist derzeit nur für Windows eingerichtet.": "The DPS meter companion is currently configured for Windows only.",
  "DPS-Meter konnte nicht gestartet werden. Bestätige die Windows-Abfrage oder starte BB-AION als Administrator.": "Could not start the DPS meter. Approve the Windows prompt or run BB-AION as administrator.",
  "OBS Browser-Quelle": "OBS browser source",
  "Das Kompaktfenster als transparente Browser-Quelle für OBS bereitstellen.": "Use the compact overlay as a transparent OBS browser source.",
  "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "Use separate transparent OBS browser sources for the profile window and DPS meter.",
  "Profil für OBS": "Profile for OBS",
  "Lokale Browser-URL": "Local browser URL",
  "DPS-Meter Browser-URL": "DPS meter browser URL",
  "URL kopieren": "Copy URL",
  "DPS-URL kopieren": "Copy DPS URL",
  "DPS-Meter-Quelle aktivieren": "Enable DPS meter source",
  "DPS-Meter · Live-Vorschau": "DPS meter · live preview",
  "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "Enable the OBS source and start the DPS meter to see the preview.",
  "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "The DPS meter source is disabled in OBS settings.",
  "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "Set the DPS browser source to {width} × {height} px.",
  "DPS-Meter OBS-Live-Vorschau": "DPS meter OBS live preview",
  "DPS-OBS-URL kopiert.": "DPS OBS URL copied.",
  "DPS-OBS-URL konnte nicht kopiert werden.": "Could not copy the DPS OBS URL.",
  "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "Enable the OBS browser source first.",
  "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "Add a separate browser source in OBS for the profile window and DPS meter, using each matching URL. Both sources run locally on this PC. BB-AION 2 Stats must stay open or continue running in the system tray.",
  "OBS-Quelle aktivieren": "Enable OBS source",
  "OBS-Quelle stoppen": "Stop OBS source",
  "OBS-Quelle erneut starten": "Restart OBS source",
  "OBS-Quelle ist ausgeschaltet.": "OBS source is off.",
  "OBS-Quelle aktiv · nur lokal verfügbar.": "OBS source is active · available on this PC only.",
  "OBS-Quelle wartet auf den lokalen Server.": "OBS source is waiting for the local server.",
  "Empfohlene Browser-Quelle: {width} × {height} px.": "Recommended browser source size: {width} × {height} px.",
  "OBS-Browser-Quelle auf {width} × {height} px einstellen.": "Set the OBS browser source to {width} × {height} px.",
  "In OBS unter „Quellen“ eine Browser-Quelle anlegen und die URL einfügen. Die Quelle läuft nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "In OBS, add a Browser Source under Sources and paste the URL. It runs only on this PC. BB-AION 2 Stats must stay open or continue running in the system tray.",
  "OBS-URL kopiert.": "OBS URL copied.",
  "OBS-Browser-Quelle wurde aktiviert.": "OBS browser source enabled.",
  "OBS-Browser-Quelle wurde gestoppt.": "OBS browser source stopped.",
  "OBS-Status konnte nicht geladen werden.": "Could not load OBS status.",
  "OBS-Quelle konnte nicht aktualisiert werden.": "Could not update the OBS source.",
  "OBS-URL konnte nicht kopiert werden.": "Could not copy the OBS URL.",
  "Der lokale OBS-Port {port} ist bereits belegt. Schließe das andere Programm und versuche es erneut.": "The local OBS port {port} is already in use. Close the other program and try again.",
  "Windows verweigert den lokalen OBS-Port {port}.": "Windows denied access to local OBS port {port}.",
  "Der lokale OBS-Webserver konnte nicht gestartet werden.": "Could not start the local OBS web server.",
  "Warte auf BB-AION 2 Stats …": "Waiting for BB-AION 2 Stats …",
  "Profil": "Profile",
  "Verbindung wird hergestellt": "Connecting",
  "Keine Verbindung": "Not connected",
  "Aktiviere die OBS-Quelle in den App-Einstellungen.": "Enable the OBS source in the app settings.",
  "VERBINDUNG · OFFLINE": "CONNECTION · OFFLINE",
  "Die OBS-Quelle ist in der Desktop-App ausgeschaltet.": "The OBS source is turned off in the desktop app.",
  "Das OBS-Profil wurde nicht gefunden.": "The OBS profile could not be found.",
  "BB-AION 2 Stats ist gerade nicht erreichbar.": "BB-AION 2 Stats is currently unavailable.",
  "Profil und Fenstergröße in BB-AION 2 Stats unter Einstellungen → OBS Browser-Quelle ändern.": "Change the profile and window size in BB-AION 2 Stats under Settings → OBS Browser Source.",
  "OBS-Hinweis": "OBS help",
  "OBS-Hinweis anzeigen": "Show OBS help",
  "OBS-Overlay ausblenden": "Hide OBS overlay",
  "Schließen": "Close",
  "BB-AION 2 Stats · Einblenden": "BB-AION 2 Stats · Show overlay",
  "Bitte zuerst ein gültiges Profil auswählen.": "Select a valid profile first.",
  "Kompaktansicht": "Compact view",
  "Ausrüstung anzeigen": "Show equipment",
  "Event-Zeitplan anzeigen": "Show event schedule",
  "Bereichsreihenfolge": "Section order",
  "Profil zuerst": "Profile first",
  "Events zuerst": "Events first",
  "Ansicht und Reihenfolge werden nur auf diesem PC gespeichert.": "View and order are stored on this PC only.",
  "Ruhezeiten aktiv": "Quiet hours enabled",
  "Von": "From",
  "Bis": "Until",
  "Während der Ruhezeit bleiben die Timer sichtbar, Meldungen und Ton werden unterdrückt.": "Timers remain visible during quiet hours, but alerts and sounds are suppressed.",
  "Neue Version verfügbar": "New version available",
  "Update wird heruntergeladen": "Downloading update",
  "Version {version} ist verfügbar. Du kannst sie jetzt herunterladen oder später fortfahren.": "Version {version} is available. You can download it now or later.",
  "Jetzt aktualisieren": "Update now",
  "Erneut versuchen": "Try again",
  "Download läuft …": "Download in progress …",
  "Jetzt neu starten": "Restart now",
  "Im Hintergrund fortfahren": "Continue in background",
  "Später neu starten": "Restart later",
  "Später": "Later",
  "Update starten": "Start update",
  "Programm wird neu gestartet …": "Restarting the app …",
  "Deine Einstellungen bleiben beim Aktualisieren erhalten.": "Your settings will be kept during the update.",
  "Dashboard-Einstellungen konnten nicht gespeichert werden.": "Could not save dashboard settings.",
  "AION 2 hat nicht rechtzeitig geantwortet. Der letzte erfolgreiche Stand bleibt gespeichert; versuche es später erneut.": "AION 2 did not respond in time. The last successful data remains saved; try again later.",
  "Die Verbindung zu AION 2 konnte nicht hergestellt werden. Prüfe deine Internetverbindung; der letzte erfolgreiche Stand bleibt gespeichert.": "Could not connect to AION 2. Check your internet connection; the last successful data remains saved.",
  "DASHBOARD · DESKTOP": "DASHBOARD · DESKTOP",
  "Noch nicht geprüft": "Not checked yet",
  "Programmversion und Updates": "App version and updates",
  "Version wird geprüft": "Checking version",
  "Einstellungen öffnen": "Open settings",
  "Einstellungen": "Settings",
  "Charakter aktualisieren": "Refresh character",
  "Aktualisieren": "Refresh",
  "DEIN AION-ÜBERBLICK": "YOUR AION OVERVIEW",
  "Alles Wichtige.": "Everything that matters.",
  "Ein eigenes Fenster.": "In its own window.",
  "Charakterwerte, Profilbild und Event-Countdowns direkt auf dem Desktop – unabhängig vom Stream Deck.": "Character stats, profile picture, and event countdowns on your desktop — independent of Stream Deck.",
  "PROFIL VERBINDEN": "CONNECT PROFILE",
  "Dein Charakter": "Your character",
  "GESPEICHERTE PROFILE": "SAVED PROFILES",
  "Profil hinzufügen": "Add profile",
  "Gespeicherte Profile": "Saved profiles",
  "Charaktername": "Character name",
  "Server": "Server",
  "Region": "Region",
  "Europa": "Europe",
  "Nordamerika Ost": "North America East",
  "Nordamerika West": "North America West",
  "Südamerika": "South America",
  "Asien": "Asia",
  "Aktualisierung": "Refresh interval",
  "Jede Minute": "Every minute",
  "Alle 5 Minuten": "Every 5 minutes",
  "Alle 10 Minuten": "Every 10 minutes",
  "Alle 15 Minuten": "Every 15 minutes",
  "PROFIL LADEN": "LOAD PROFILE",
  "Die Auswahl wird nur auf diesem PC gespeichert.": "Your selection is stored on this PC only.",
  "Charakterbereiche": "Character sections",
  "Übersicht": "Overview",
  "Charakterverlauf": "Character history",
  "Vergleich": "Compare",
  "Ziele & Notizen": "Goals & Notes",
  "Kein Profil ausgewählt": "No profile selected",
  "AION 2 · CHARAKTER": "AION 2 · CHARACTER",
  "Noch kein Profil": "No profile yet",
  "Name und Region auswählen": "Choose a name and region",
  "Charakterdaten eintragen": "Enter character details",
  "BEREIT": "READY",
  "KAMPFKRAFT": "COMBAT POWER",
  "Öffentlicher Profilwert": "Public profile value",
  "ITEM-LEVEL": "ITEM LEVEL",
  "Offizieller Gearscore-Wert": "Official gear score value",
  "DEINE AUSRÜSTUNG": "YOUR EQUIPMENT",
  "Aktuell ausgerüstet": "Currently equipped",
  "PROFIL AUSWÄHLEN": "SELECT A PROFILE",
  "Ausrüstung wird nach dem Laden eines öffentlichen Profils angezeigt.": "Equipment appears after loading a public profile.",
  "Aktuell ausgerüstete Items": "Currently equipped items",
  "Noch kein erfolgreicher Abruf": "No successful fetch yet",
  "Datenstand · noch kein Abruf": "DATA · NO FETCH YET",
  "SERVER · —": "SERVER · —",
  "FORTSCHRITT DEINES CHARAKTERS": "YOUR CHARACTER PROGRESS",
  "Wähle ein geladenes Profil aus.": "Select a loaded profile.",
  "HTML-Bericht exportieren": "Export HTML report",
  "↻ Jetzt aktualisieren": "↻ Refresh now",
  "KAMPFKRAFT SEIT ERSTEM STAND": "COMBAT POWER SINCE FIRST SNAPSHOT",
  "ITEM-LEVEL SEIT ERSTEM STAND": "ITEM LEVEL SINCE FIRST SNAPSHOT",
  "Noch keine Verlaufsdaten": "No history yet",
  "GESPEICHERTE STÄNDE": "SAVED SNAPSHOTS",
  "Neue Stände werden bei Änderungen gespeichert": "New snapshots are saved when values change",
  "Kampfkraft": "Combat Power",
  "Werteverlauf": "Stat history",
  "Verlaufswert auswählen": "Choose a history metric",
  "Item-Level": "Item Level",
  "Zeitraum": "Period",
  "7 Tage": "7 days",
  "30 Tage": "30 days",
  "Gesamter Verlauf": "All history",
  "Nach erfolgreichen Profilabrufen erscheinen hier die Veränderungen.": "Changes appear here after successful profile fetches.",
  "Ausrüstungsveränderungen": "Equipment changes",
  "Neue, entfernte oder verbesserte Teile zwischen zwei gespeicherten Ständen": "Items added, removed, or improved between two saved snapshots",
  "Vergleichsstand": "Compare with snapshot",
  "Früheren Stand auswählen": "Select an earlier snapshot",
  "Gespeicherte Stände": "Saved snapshots",
  "Nur bestätigte öffentliche Profilwerte": "Confirmed public profile values only",
  "Der Verlauf beginnt nach dem nächsten erfolgreichen Profilabruf.": "History starts after the next successful profile fetch.",
  "Die Verlaufsdaten werden lokal auf diesem PC gespeichert. Itemdetails erscheinen nur, wenn der öffentliche Profildienst sie liefert.": "History is stored locally on this PC. Item details appear only when provided by the public profile service.",
  "PROFILE IM DIREKTVERGLEICH": "SIDE-BY-SIDE PROFILE COMPARISON",
  "Charaktere vergleichen": "Compare characters",
  "Vergleiche gespeicherte Werte und die öffentlich gelieferte Ausrüstung.": "Compare saved stats and publicly available equipment.",
  "Charakter A": "Character A",
  "Charakter B": "Character B",
  "Wähle zwei gespeicherte Profile aus.": "Choose two saved profiles.",
  "Ausrüstung nach Platz": "Equipment by slot",
  "Nur Unterschiede aus den gelieferten Profildaten werden gezeigt.": "Only differences present in the profile data are shown.",
  "PERSÖNLICHER CHARAKTERPLANER": "PERSONAL CHARACTER PLANNER",
  "Ausrüstungsziele": "Equipment goals",
  "Eigene Wunsch-Items und Fortschritt pro Charakter festhalten.": "Track desired items and progress for each character.",
  "Ausrüstungsziel": "Equipment goal",
  "z. B. bessere Hauptwaffe": "e.g. a better main-hand weapon",
  "Ziel hinzufügen": "Add goal",
  "Noch keine Ausrüstungsziele für dieses Profil eingetragen.": "No equipment goals for this profile yet.",
  "Charakternotizen": "Character notes",
  "Nur lokal auf diesem PC gespeichert.": "Stored locally on this PC only.",
  "Notizen zum Charakter": "Character notes",
  "Halte hier eigene Hinweise, Pläne oder Ziele fest …": "Keep your own notes, plans, or goals here …",
  "Notiz speichern": "Save note",
  "Ausrüstungsziele und Notizen sind persönliche Einträge. Sie werden nicht automatisch aus dem Spiel abgeleitet oder mit AION 2 synchronisiert.": "Equipment goals and notes are personal entries. They are not read from the game or synced with AION 2.",
  "AION 2 · ITEMDETAILS": "AION 2 · ITEM DETAILS",
  "Ausrüstung": "Equipment",
  "Schließen": "Close",
  "Die Itemwerte werden geladen.": "Loading item stats.",
  "Grundwerte": "Main stats",
  "Zusatzeffekte": "Additional effects",
  "Steine": "Stones",
  "Fähigkeiten": "Skills",
  "Item auswählen, um Werte, Steine und passende Seelenbindungen für die erkannte Klasse zu prüfen.": "Select an item to check its stats, stones, and class-specific soul-binding recommendations.",
  "KLASSENEMPFEHLUNG": "CLASS RECOMMENDATION",
  "Seelenbindung": "Soul binding",
  "Seelenbindungsempfehlung": "Soul-binding recommendation",
  "Seelenbindung · {className}": "Soul binding · {className}",
  "PvE-Guide · {date}": "PvE guide · {date}",
  "PvE-Spielerdaten · {date} · {players} Spieler": "PvE player data · {date} · {players} players",
  "Brawler-PvE-Prioritäten zeigen häufige Bindungen von 652 Top-Spielern und mögliche Werte im Global-Client. Sie sind eine statistische Orientierung, keine BiS-Garantie. Quelle: ": "Brawler PvE priorities reflect common soul bindings among 652 top players and values available on the Global client. They are statistical guidance, not a BiS guarantee. Source: ",
  "GamersTogether · Brawler-Seelenbindung": "GamersTogether · Brawler soul binding",
  "Max. {value}": "Max. {value}",
  "Klasse „{className}“ nicht erkannt. Es werden keine Klassenwerte geraten.": "Class “{className}” is not recognized. No class-specific values will be guessed.",
  "Für diesen Ausrüstungsplatz enthält der Guide keine bestätigte Empfehlung.": "The guide has no verified recommendation for this equipment slot.",
  "Klasse {className} und {slot} erkannt. Die Itemwerte werden mit den Empfehlungen abgeglichen, sobald der Profildienst sie liefert.": "Detected {className} and {slot}. Item values will be compared with the recommendations when the profile service returns them.",
  "Klasse und Ausrüstungsplatz erkannt. Die ausgelesenen Bindungszeilen sind unten markiert.": "Class and equipment slot detected. Soul-binding lines returned by the profile are marked below.",
  "Das öffentliche Profil liefert für dieses Item keine auswertbaren Bindungszeilen. Die Empfehlungen bleiben sichtbar.": "The public profile returned no soul-binding lines to compare for this item. Recommendations are still shown.",
  "Wakayashi-PvE-Empfehlungen. Präzision und Kritischer Treffer nur bis zum jeweiligen Raid-Cap priorisieren; Schwellen können sich mit Updates ändern.": "Wakayashi PvE recommendations. Prioritize Accuracy and Critical Hit only until the relevant raid caps; thresholds may change with updates.",
  "Priorität {number}": "Priority {number}",
  "oder": "or",
  "Vorhanden": "ON ITEM",
  "Teilweise": "PARTIAL",
  "Fehlt": "MISSING",
  "Keine Daten": "NO DATA",
  "ⓘ Hilfe": "ⓘ Help",
  "VORHANDEN": "ON ITEM",
  "TEILWEISE": "PARTIAL",
  "FEHLT": "MISSING",
  "KEINE DATEN": "NO DATA",
  "So liest du die Empfehlungen": "How to read recommendations",
  "P1 ist die höchste Priorität; danach folgen P2, P3 und so weiter.": "P1 is the highest priority, followed by P2, P3, and so on.",
  "Bei „und“ müssen alle Werte im Ziel vorhanden sein. „Oder“ zeigt wählbare Alternativen.": "For “and” goals, every listed value is needed. “Or” shows alternatives.",
  "Die empfohlene Bindung ist auf diesem Item zu finden.": "The recommended binding is present on this item.",
  "Bei einem gemeinsamen Ziel ist bisher nur ein Teil vorhanden.": "Only part of a combined goal is present so far.",
  "Die Empfehlung wurde unter den Itemwerten nicht gefunden.": "The recommendation was not found among this item's values.",
  "Der Profildienst hat keine Werte für den Vergleich geliefert.": "The profile service did not provide values for comparison.",
  "PvE-Prioritäten unterscheiden sich nach Klasse und Ausrüstungsplatz. Bei Brawler zeigen Prozentwerte den Anteil der erfassten Top-Spieler mit dieser Bindung, keine BiS-Garantie.": "PvE priorities vary by class and equipment slot. For Brawler, percentages show the share of sampled top players with that line, not a best-in-slot guarantee.",
  "Dieser Ausrüstungsplatz ist laut Guide fest und kann nicht neu seelengebunden werden.": "The guide marks this equipment slot as fixed; it cannot be soul-bound again.",
  "Gürtel und Amulett haben laut Wakayashi keine neu rollbaren Seelenbindungen.": "According to Wakayashi, belts and amulets cannot be rerolled with soul bindings.",
  "und": "and",
  "ZEITPLAN IM BLICK": "EVENT SCHEDULE",
  "Die nächsten Events": "Upcoming events",
  "EUROPA": "EUROPE",
  "GEPLANTE ZEITEN": "SCHEDULED TIMES",
  "REGISTRIERUNG · 3 MIN.": "REGISTRATION · 3 MIN.",
  "Shugo-Festival": "Shugo Festival",
  "Zeitplan wird geladen": "Loading schedule",
  "BEITRITTSFENSTER · 3 MIN.": "ENTRY WINDOW · 3 MIN.",
  "Dimensionsüberfall": "Dimensional Invasion",
  "ARTEFAKTKAMPF": "ARTIFACT BATTLE",
  "Abyss-Korridor": "Abyss Corridor",
  "EUROPA · ZEITPLAN": "EUROPE · SCHEDULE",
  "Die Eventzeiten folgen dem hinterlegten Zeitplan. Spontane Änderungen und Live-Ergebnisse werden nicht abgerufen.": "Event times follow the configured schedule. Live changes and results are not fetched.",
  "ÖFFENTLICHE PROFILDATEN · NUR LESEND": "PUBLIC PROFILE DATA · READ ONLY",
  "BBAION WEBSITES ↗": "BBAION WEBSITE ↗",
  "Event-Benachrichtigungen": "Event notifications",
  "Benachrichtigungen aktiv": "Notifications enabled",
  "Der Hinweis erscheint zum geplanten Start. Die Zeiten beruhen auf dem hinterlegten Event-Zeitplan.": "A notification appears at the scheduled start. Times follow the configured event schedule.",
  "Ton": "Sound",
  "Benachrichtigungston": "Notification sound",
  "AION-Glocke": "AION bell",
  "Kristall": "Crystal",
  "Tiefer Signalton": "Low alert tone",
  "Eigene Audiodatei": "Custom audio file",
  "Ohne Ton": "No sound",
  "Ton auswählen …": "Choose sound …",
  "Test abspielen": "Play test",
  "Lautstärke": "Volume",
  "Die installierte Version wird über GitHub geprüft. Du kannst die Prüfung jederzeit manuell starten.": "The installed version is checked through GitHub. You can also check manually at any time.",
  "Auf GitHub nach Updates prüfen": "Check GitHub for updates",
  "Update herunterladen": "Download update",
  "Neu starten und aktualisieren": "Restart and update",
  "Deine Profileinstellungen bleiben beim Aktualisieren erhalten. Das Programm wird zum Installieren geschlossen und danach neu gestartet.": "Your profile settings are kept during the update. The app closes to install the update and then restarts.",
  "BB-Aion 2 Stats im Web": "BB-Aion 2 Stats online",
  "Öffne die Projektseite oder die Website direkt in deinem Browser.": "Open the project page or website in your browser.",
  "GitHub-Projekt öffnen ↗": "Open GitHub project ↗",
  "Website öffnen ↗": "Open website ↗",
  "Programmhilfe": "Help",
  "Die kurze Einführung erklärt Profile, Verlauf, Vergleich, Notizen und Updates.": "The introduction explains profiles, history, comparison, notes, and updates.",
  "Einführung erneut ansehen": "View introduction again",
  "EINSTELLUNGEN SPEICHERN": "SAVE SETTINGS",
  "START-HILFE · {step}": "QUICK START · {step}",
  "BB-AION 2 STATS · ERSTE SCHRITTE": "BB-AION 2 STATS · GETTING STARTED",
  "Willkommen": "Welcome",
  "Einführung überspringen": "Skip introduction",
  "Zurück": "Back",
  "Weiter": "Next",
  "Fertig": "Done",
  "Sprache": "Language",
  "Programmsprache": "App language",
  "Deutsch": "Deutsch",
  "English": "English",
  "Die Sprache wird sofort für Oberfläche, Items und Kompaktfenster übernommen.": "The language applies immediately to the interface, items, and compact window.",
  "Sprache der App": "App language",
  "Alle Texte und – sofern vom Profildienst geliefert – Itemnamen werden in der gewählten Sprache angezeigt.": "The interface and, when provided by the profile service, item names are shown in the selected language.",
  "Profil wird geladen": "Loading profile",
  "Profil nicht verfügbar": "Profile unavailable",
  "Profil noch nicht geladen": "Profile not loaded yet",
  "Charakterprofil noch nicht geladen": "Character profile not loaded yet",
  "Kompaktfenster": "Compact window",
  "BB-AION 2 Stats · Kompaktansicht": "BB-AION 2 Stats · Compact view",
  "Deckkraft und Größe": "Opacity and size",
  "Deckkraft und Größe einstellen": "Adjust opacity and size",
  "Fenster ausblenden": "Hide window",
  "Event-Countdowns": "Event countdowns",
  "START IN": "STARTS IN",
  "ABRUF · —": "FETCH · —",
  "Deckkraft": "Opacity",
  "Breite": "Width",
  "Höhe": "Height",
  "Fenster am oberen Rand ziehen. Größe auch direkt an der Ecke ändern.": "Drag the window by its top edge. Resize it from a corner.",
  "Speichern": "Save",
  "AUFRUF": "FETCH",
  "CHARAKTERBERICHT · AION 2": "CHARACTER REPORT · AION 2",
  "Letzter Abruf": "Last fetch",
  "Kein Abruf": "No fetch",
  "Werteverlauf · {metric}": "Stat history · {metric}",
  "Veränderungen im Verlauf": "History changes",
  "Ausrüstungsvergleich · {date}": "Equipment comparison · {date}",
  "Vergleichsstand": "Comparison snapshot",
  "Platz / Änderung": "Slot / change",
  "Vorher": "Before",
  "Aktuell": "Current",
  "Aktuell ausgerüstete Items": "Currently equipped items",
  "Verstärkung / Seltenheit": "Enhancement / rarity",
  "Erstellt mit BB-AION 2 Stats": "Created with BB-AION 2 Stats",
  "Bericht erstellt": "Report created",
  "Kein Vergleichsstand ausgewählt.": "No comparison snapshot selected.",
  "Die Ausrüstung wurde für einen der Stände nicht geliefert.": "Equipment data was not provided for one of the snapshots.",
  "Keine Ausrüstungsänderung zwischen den ausgewählten Ständen.": "No equipment changes between the selected snapshots.",
  "Der öffentliche Profildienst hat aktuell keine Ausrüstung geliefert.": "The public profile service did not provide equipment.",
  "Charakter verbinden": "Connect a character",
  "Mehrere Profile verwalten": "Manage multiple profiles",
  "Verlauf und Vergleich nutzen": "Use history and comparison",
  "Ziele und HTML-Bericht": "Goals and HTML report",
  "Events, Einstellungen und Updates": "Events, settings, and updates",
  "Trage links den Charakternamen ein. Server und Region helfen, das richtige öffentliche Profil zu finden. Mit „Profil laden“ werden Kampfkraft, Item-Level, Profilbild und – sofern verfügbar – die aktuelle Ausrüstung abgerufen.": "Enter the character name on the left. The server and region help find the correct public profile. Choose “Load profile” to fetch Combat Power, Item Level, the profile picture, and available equipment.",
  "Die Profilabfrage ist schreibgeschützt. Zugangsdaten oder Spieldateien werden nicht benötigt.": "Profile lookup is read-only. No account credentials or game files are needed.",
  "Über „＋ Profil“ kannst du weitere Charaktere speichern. Wähle ein Profil in der Liste, um dessen Werte anzusehen. Das kleine Fenstersymbol öffnet das verschiebbare Kompaktfenster für den jeweiligen Charakter.": "Use “＋ Profile” to save more characters. Select a profile in the list to view its stats. The small window button opens a movable compact window for that character.",
  "Profile und ihre letzten erfolgreichen Abrufe werden lokal auf diesem PC gespeichert.": "Profiles and their last successful fetches are stored locally on this PC.",
  "Im Bereich „Charakterverlauf“ siehst du gespeicherte Änderungen, kannst den Diagrammzeitraum einstellen und Ausrüstungsstände vergleichen. Der Bereich „Vergleich“ stellt zwei Profile nebeneinander.": "In “Character history” you can view saved changes, set the chart period, and compare equipment snapshots. “Compare” shows two profiles side by side.",
  "Ein Verlauf entsteht ab dem ersten erfolgreichen Abruf. Identische Abrufe werden nicht erneut als Änderung gespeichert.": "History starts with the first successful fetch. Identical fetches are not saved as new changes.",
  "Unter „Ziele & Notizen“ kannst du persönliche Ausrüstungsziele und Notizen pro Charakter festhalten. Der Verlauf lässt sich als gestalteter HTML-Bericht speichern, den du im Browser öffnen oder weitergeben kannst.": "Use “Goals & Notes” to keep personal equipment goals and notes for each character. Save the history as a styled HTML report to open or share in a browser.",
  "Der Bericht enthält ein BB-AION-2-Stats-Logo und einen Link zur Website. Private Notizen werden nicht in den Bericht übernommen.": "The report includes the BB-AION 2 Stats logo and a website link. Private notes are not included.",
  "Shugo-Festival, Dimensionsüberfall und Abyss-Korridor erscheinen mit ihren geplanten Countdowns. In den Einstellungen verwaltest du Meldungen, Ton, Links zu GitHub und Website sowie die manuelle Updateprüfung über GitHub.": "Shugo Festival, Dimensional Invasion, and Abyss Corridor show their scheduled countdowns. Settings include alerts, sound, GitHub and website links, and a manual GitHub update check.",
  "Das Programm bleibt ein eigenständiges Windows-Programm und ist unabhängig vom Elgato Stream Deck Plugin.": "This is a standalone Windows app, separate from the Elgato Stream Deck plugin.",
  "Der Profildienst hat die Ausrüstung gerade nicht geliefert.": "The profile service did not provide equipment.",
  "Der öffentliche Profildienst hat die Ausrüstung gerade nicht geliefert.": "The public profile service did not provide equipment.",
  "Im öffentlichen Charakterprofil ist aktuell keine Ausrüstung gelistet.": "No equipment is currently listed in the public character profile.",
  "Item auswählen, um Verstärkung, Werte und eingesetzte Steine anzusehen.": "Select an item to view enhancement, stats, and equipped stones.",
  "Keine öffentlichen Angaben": "No public details",
  "Wert": "Value",
  "Itemdetails": "Item details",
  "Ausrüstung auswählen": "Select equipment",
  "Arkane Karte": "Arcana",
  "Datenstand · noch kein Abruf": "DATA · NO FETCH YET",
  "DATENSTAND · NOCH KEIN ABRUF": "DATA · NO FETCH YET",
  "Für dieses Profil liegt noch kein erfolgreicher Abruf vor.": "No successful fetch is available for this profile.",
  "LETZTER ABRUF · {age}": "LAST FETCH · {age}",
  "DATENSTAND VERALTET · {age}": "DATA IS STALE · {age}",
  "LETZTER STAND · {age}": "LAST SAVED DATA · {age}",
  "Der letzte Abruf ist fehlgeschlagen. ": "The latest fetch failed. ",
  "Der erfolgreiche Abruf liegt länger als zwei Aktualisierungsintervalle zurück. ": "The last successful fetch is more than two refresh intervals old. ",
  "Letzter erfolgreicher Abruf: {date}. Automatische Aktualisierung: alle {minutes} Min.": "Last successful fetch: {date}. Automatic refresh: every {minutes} min.",
  "SERVER · {server} · {region}": "SERVER · {server} · {region}",
  "Profil geladen": "PROFILE LOADED",
  "LETZTER STAND": "LAST SAVED DATA",
  "PROFIL GELADEN": "PROFILE LOADED",
  "WIRD GELADEN": "LOADING",
  "NICHT GELADEN": "NOT LOADED",
  "ABRUF FEHLGESCHLAGEN": "FETCH FAILED",
  "Ausrüstung wird geladen …": "Loading equipment …",
  "DERZEIT NICHT VERFÜGBAR": "CURRENTLY UNAVAILABLE",
  "0 ITEMS": "0 ITEMS",
  "ITEM": "ITEM",
  "ITEMS": "ITEMS",
  "Item auswählen": "Select item",
  "Itemwerte werden geladen …": "Loading item stats …",
  "Die Itemwerte sind derzeit nicht verfügbar.": "Item stats are currently unavailable.",
  "Vom Profildienst nicht geliefert": "Not provided by the profile service",
  "Werte werden geladen …": "Loading values …",
  "Keine Grundwerte geliefert": "No main stats provided",
  "Keine Zusatzeffekte geliefert": "No additional effects provided",
  "Keine Steine eingesetzt": "No stones equipped",
  "Keine Fähigkeiten eingetragen": "No skills listed",
  "Angezeigte Werte stammen aus dem öffentlichen Charakterprofil.": "Displayed stats come from the public character profile.",
  "Die Itemwerte konnten nicht geladen werden. Bitte später erneut versuchen.": "Item stats could not be loaded. Please try again later.",
  "Zeit unbekannt": "Time unknown",
  "Ausgangsstand": "Baseline snapshot",
  "Keine Werteänderung": "No stat changes",
  "Noch keine Verlaufsdaten": "No history yet",
  "Ausgangsstand gespeichert": "Baseline saved",
  "Weitere Werte erscheinen, sobald sich etwas ändert": "More stats appear when something changes",
  "Neue Stände werden bei Änderungen gespeichert": "New snapshots are saved when values change",
  "Werteverlauf": "Stat history",
  "Stand": "snapshot",
  "Stände": "snapshots",
  "letzte {days} Tage": "last {days} days",
  "gesamter Verlauf": "all history",
  "Für {range} liegen noch keine gespeicherten Werte vor. Wähle einen längeren Zeitraum.": "No saved stats are available for the {range}. Choose a longer period.",
  "Mindestens zwei Stände nötig": "At least two snapshots are required",
  "Der Ausrüstungsvergleich erscheint nach einem weiteren erfolgreichen Abruf.": "Equipment comparison appears after another successful fetch.",
  " · CP ": " · CP ",
  "Kampfkraft —": "Combat Power —",
  "Item-Level —": "Item Level —",
  "{combat} Kampfkraft · {gear} Item-Level seit {date}": "{combat} Combat Power · {gear} Item Level since {date}",
  "Der Profildienst hat die Ausrüstung nicht bei beiden Ständen geliefert. Werte werden deshalb nicht geschätzt.": "The profile service did not provide equipment for both snapshots. No values are estimated.",
  "Zwischen diesen Ständen wurde keine Ausrüstungsänderung gemeldet.": "No equipment changes were reported between these snapshots.",
  "Ausrüstungsteil geändert": "equipment item changed",
  "Ausrüstungsteile geändert": "equipment items changed",
  " Ausrüstungsänderung": " equipment change",
  " Ausrüstungsänderungen": " equipment changes",
  "Nicht ausgerüstet": "Not equipped",
  "Entfernt": "Removed",
  "Neu": "NEW",
  "WERTE GEÄNDERT": "STATS CHANGED",
  "AUSGETAUSCHT": "REPLACED",
  "ENTFERNT": "REMOVED",
  "NEU": "NEW",
  "Unbekanntes Item": "Unknown item",
  "Verglichen werden zuletzt erfolgreich gespeicherte öffentliche Profilstände. Aktualisiert: {dates}": "Comparing the last successfully saved public profiles. Updated: {dates}",
  "Lege über „＋ Profil“ ein zweites Charakterprofil an, um Werte und Ausrüstung zu vergleichen.": "Add a second character profile with “＋ Profile” to compare stats and equipment.",
  "Wähle zwei gespeicherte Charakterprofile aus.": "Choose two saved character profiles.",
  "Für {missing} liegt noch kein erfolgreicher Profilabruf vor. Lade diese Profile zuerst in der Übersicht.": "There is no successful fetch for {missing}. Load those profiles from Overview first.",
  "CHARAKTER A": "CHARACTER A",
  "CHARAKTER B": "CHARACTER B",
  "KAMPFKRAFT": "COMBAT POWER",
  "UNTERSCHIED A − B": "DIFFERENCE A − B",
  "Der Profildienst hat die Ausrüstung nicht für beide Charaktere geliefert. Die Werte oben bleiben vergleichbar.": "The profile service did not provide equipment for both characters. The stats above can still be compared.",
  "Die aktuell gelieferten Ausrüstungsteile sind gleich.": "The currently provided equipment is the same.",
  "Ziel erledigt: {text}": "Goal completed: {text}",
  "Ziel entfernen": "Remove goal",
  "Ziel entfernen: {text}": "Remove goal: {text}",
  "Lege ein Profil an und lade den Charakter, um Ziele und Notizen zuzuordnen.": "Add a profile and load its character to keep goals and notes for it.",
  "Ziele und Notizen konnten nicht gespeichert werden.": "Goals and notes could not be saved.",
  "Für dieses Profil sind bereits 60 Ziele gespeichert.": "This profile already has 60 saved goals.",
  "Ziele und Notizen wurden lokal gespeichert.": "Goals and notes were saved locally.",
  "Bitte einen Charakternamen eintragen.": "Enter a character name.",
  "Öffentliches Profil wird gesucht …": "Searching public profile …",
  "AION-2-Profildienst wird abgefragt": "Contacting AION 2 profile service",
  "AION-2-Profildienst erreichbar": "AION 2 profile service reachable",
  "AION-2-Profildienst nicht erreichbar": "AION 2 profile service unreachable",
  "Gespeicherter letzter Stand": "Last saved snapshot",
  "Profil noch nicht geladen": "Profile not loaded yet",
  "Profil konnte nicht geladen werden": "Could not load profile",
  "Profil erfolgreich aktualisiert.": "Profile updated successfully.",
  "Das Profil konnte nicht geladen werden.": "Could not load profile.",
  "Das Profil konnte nicht geladen werden. Bitte prüfe Name, Region, Server und ob das Profil öffentlich ist.": "Could not load profile. Check the name, region, server, and whether the profile is public.",
  "Prüfe deine Internetverbindung. Der letzte erfolgreiche Stand bleibt gespeichert.": "Check your internet connection. The last successful snapshot is kept.",
  "Der Profildienst antwortet langsam. Der letzte erfolgreiche Stand bleibt gespeichert; versuche es später erneut.": "The profile service is responding slowly. The last successful snapshot is kept; try again later.",
  "Warte kurz oder stelle im Profil ein längeres Aktualisierungsintervall ein.": "Wait a moment or choose a longer refresh interval in the profile.",
  "Der öffentliche Profildienst liefert gerade keine verwendbaren Daten. Behalte den letzten Stand und versuche es später erneut.": "The public profile service is not returning usable data. The last saved snapshot is kept; try again later.",
  "Prüfe, ob das Profil öffentlich ist. Fehlende Werte werden nicht geschätzt; lade später erneut.": "Check whether the profile is public. Missing values are not estimated; try again later.",
  "Prüfe Region und Server und versuche es erneut.": "Check the region and server, then try again.",
  "Trage zuerst den Charakternamen ein.": "Enter the character name first.",
  "Trage den passenden Server im Serverfeld ein.": "Enter the correct server in the server field.",
  "Prüfe Name, Server und Region; das AION-2-Profil muss öffentlich sein.": "Check the name, server, and region; the AION 2 profile must be public.",
  "Nächster Schritt: ": "Next step: ",
  "Gespeichertes Profil ausgewählt.": "Saved profile selected.",
  "Name und Server dieses Charakters eintragen.": "Enter this character's name and server.",
  "Profil erfolgreich aktualisiert.": "Profile updated successfully.",
  "Charakter geändert · {name}": "Character updated · {name}",
  "Profil auswählen": "Select profile",
  "Neues Profil": "New profile",
  "Charakter noch nicht eingerichtet": "Character not configured yet",
  "Kompaktfenster für {name}": "Compact window for {name}",
  "Kompaktfenster für „{name}“ geöffnet.": "Compact window for “{name}” opened.",
  "Kompaktfenster konnte nicht geöffnet werden.": "Could not open compact window.",
  "Profil löschen": "Delete profile",
  "Profil löschen?": "Delete this profile?",
  "Das gespeicherte Profil „{name}“ wird von diesem PC entfernt.": "The saved profile “{name}” will be removed from this PC.",
  "Dieser Vorgang kann nicht rückgängig gemacht werden.": "This action cannot be undone.",
  "Abbrechen": "Cancel",
  "PROFILVERWALTUNG": "PROFILE MANAGEMENT",
  "BB-AION 2 STATS · PROFIL": "BB-AION 2 STATS · PROFILE",
  "Profil „{name}“ wirklich löschen?": "Delete profile “{name}”?",
  "Profil konnte nicht ausgewählt werden.": "Could not select profile.",
  "Profil konnte nicht gelöscht werden.": "Could not delete profile.",
  "Noch ein Profil": "Another profile",
  "Profil erfolgreich aktualisiert.": "Profile updated successfully.",
  "Profilname · {name}": "Profile · {name}",
  "START IN": "STARTS IN",
  "OFFEN": "OPEN",
  "REGISTRIERUNG OFFEN": "REGISTRATION OPEN",
  "ZEITPLAN": "SCHEDULE",
  "REGION · {region}": "REGION · {region}",
  "SÜDAMERIKA": "SOUTH AMERICA",
  "NA OST": "NA EAST",
  "NA WEST": "NA WEST",
  "ASIEN": "ASIA",
  "Einstellungen konnten nicht gespeichert werden.": "Could not save settings.",
  "Benachrichtigungseinstellungen gespeichert.": "Notification settings saved.",
  "Bitte zuerst eine Audiodatei auswählen.": "Choose an audio file first.",
  "Kein eigener Ton ausgewählt": "No custom sound selected",
  "HTML-Bericht wird vorbereitet …": "Preparing HTML report …",
  "HTML-Bericht exportieren": "Export HTML report",
  "HTML-Bericht wurde im Download-Ordner gespeichert.": "HTML report saved to Downloads.",
  "HTML-Bericht konnte nicht gespeichert werden.": "Could not save HTML report.",
  "Lade zuerst ein öffentliches Charakterprofil, damit der HTML-Bericht Werte enthält.": "Load a public character profile first so the HTML report has data.",
  "HTML-Bericht konnte nicht erstellt werden.": "Could not create HTML report.",
  "Bericht wird vorbereitet …": "Preparing report …",
  "HTML-Bericht als HTML speichern": "Save history as HTML",
  "Nächster Start · {time}": "Next start · {time}",
  "PROFIL GELADEN": "PROFILE LOADED",
  "Version wird geprüft": "Checking version",
  "Version {version} · aktuell": "Version {version} · up to date",
  "Update v{version} verfügbar": "Update v{version} available",
  "Update · {percent}%": "Update · {percent}%",
  "Update ist bereit": "Update ready",
  "Versionsprüfung fehlgeschlagen": "Version check failed",
  "Download fehlgeschlagen": "Download failed",
  "Versionscheck in installierter Version": "Version check requires the installed app",
  "Du verwendest bereits die aktuelle Version {version}.": "You already have the latest version {version}.",
  "Version {version} ist verfügbar. Du kannst den Download jetzt starten.": "Version {version} is available. You can start the download now.",
  "Suche nach der neuesten Version …": "Checking for the latest version …",
  "Update wird heruntergeladen · {percent}%": "Downloading update · {percent}%",
  "Version {version} ist bereit zur Installation.": "Version {version} is ready to install.",
  "GitHub ist gerade nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.": "GitHub is unavailable. Check your internet connection and try again.",
  "Das Update konnte nicht abgeschlossen werden. Bitte versuche es später erneut.": "The update could not be completed. Please try again later.",
  "Updates innerhalb des Programms sind für die portable Version nicht verfügbar.": "In-app updates are not available in the portable version.",
  "Die Versionsprüfung ist in der installierten Programmversion verfügbar.": "Version checks are available in the installed app.",
  "Die installierte Version wird über GitHub geprüft. Du kannst die Prüfung jederzeit manuell starten.": "The installed version is checked through GitHub. You can check manually at any time.",
  "Das Update konnte nicht abgeschlossen werden. Bitte versuche es später erneut.": "The update could not be completed. Please try again later.",
  "CHARAKTERBERICHT · AION 2": "CHARACTER REPORT · AION 2",
  "Werteverlauf ·": "Stat history ·",
  "Kampfkraft seit": "Combat Power since",
  "Item-Level seit": "Item Level since",
  "Letzte {days} Tage": "Last {days} days",
  "ALLE": "ALL",
  "ERLEDIGT": "DONE",
  "NUR LESEND": "READ ONLY",
  "AION 2": "AION 2",
  "Level {level}": "Level {level}",
  "Klassenicon: {className}": "Class icon: {className}",
  "Öffentliches Profilbild von {name}": "Public profile picture of {name}",
  "Profilbild von {name}": "Profile picture of {name}",
  "Ausrüstungsteil geändert": "equipment item changed",
  "Ausrüstungsteile geändert": "equipment items changed",
  "Kampfkraft {delta}": "Combat Power {delta}",
  "Item-Level {delta}": "Item Level {delta}",
  "{count} Ausrüstungsteil geändert": "{count} equipment item changed",
  "{count} Ausrüstungsteile geändert": "{count} equipment items changed",
  "Keine Werteänderung": "No stat changes",
  "Profil erfolgreich aktualisiert.": "Profile updated successfully.",
  "Letzter Abruf fehlgeschlagen": "Last fetch failed",
  "Profil konnte nicht geladen werden": "Could not load profile",
  "Einstellungen konnten nicht gespeichert werden.": "Could not save settings.",
  "Name und Server dieses Charakters eintragen.": "Enter this character's name and server.",
  "Profil konnte nicht gespeichert werden.": "Could not save profile.",
  "Profil wurde während des Abrufs geändert. Bitte erneut laden.": "The profile changed during lookup. Please load it again.",
  "Der HTML-Bericht ist ungültig oder zu groß.": "The HTML report is invalid or too large.",
  "Der Bericht konnte nicht im Download-Ordner gespeichert werden. Prüfe den verfügbaren Speicherplatz und versuche es erneut.": "Could not save the report to Downloads. Check the available disk space and try again.",
  "Charakterverlauf als HTML speichern": "Save character history as HTML",
  "HTML-Bericht": "HTML report",
  "HTML-Bericht speichern": "Save HTML report",
  "Benachrichtigungston auswählen": "Choose notification sound",
  "Audiodateien": "Audio files",
  "Shugo-Festival": "Shugo Festival",
  "Das Shugo-Festival beginnt jetzt.": "The Shugo Festival is starting now.",
  "Der Dimensionsüberfall beginnt jetzt.": "The Dimensional Invasion is starting now.",
  "Der Abyss-Korridor beginnt jetzt.": "The Abyss Corridor is starting now.",
  "BB-AION 2 Stats läuft weiter": "BB-AION 2 Stats is still running",
  "BB-AION 2 Stats öffnen": "Open BB-AION 2 Stats",
  "Programm beenden": "Quit",
  "Profil " : "Profile ",
  " Profil " : " Profile ",
  " · EUROPA": " · EUROPE",
  " · ZEITPLAN": " · SCHEDULE",
  "Profil wird geladen …": "Loading profile …",
  "Profil nicht gefunden.": "Profile not found.",
  "Das letzte Profil kann nicht gelöscht werden.": "The last profile cannot be deleted.",
  "Der Charakter wurde während des Abrufs geändert. Bitte erneut laden.": "The character changed during lookup. Please load it again.",
  "Ein Profil wird bereits abgefragt.": "A profile is already being fetched.",
  "Die Ausrüstung ist nicht verfügbar.": "Equipment is unavailable.",
  "Der Zeitplan folgt dem Spielplan.": "The schedule follows the configured event times."
  ,"Anmeldung ist geöffnet": "Registration is open"
  ,"Beitrittsfenster ist geöffnet": "Entry window is open"
  ,"Startet gleich": "Starting soon"
  ,"Ausrüstung": "Equipment"
  ,"Amulett": "Amulet"
  ,"Gürtel": "Belt"
  ,"Stiefel": "Boots"
  ,"Armband 1": "Bracelet 1"
  ,"Armband 2": "Bracelet 2"
  ,"Umhang": "Cloak"
  ,"Ohrring 1": "Earring 1"
  ,"Ohrring 2": "Earring 2"
  ,"Handschuhe": "Gloves"
  ,"Helm": "Helmet"
  ,"Hauptwaffe": "Main-hand weapon"
  ,"Halskette": "Necklace"
  ,"Beine": "Legs"
  ,"Ring 1": "Ring 1"
  ,"Ring 2": "Ring 2"
  ,"Rune 1": "Rune 1"
  ,"Rune 2": "Rune 2"
  ,"Schulter": "Shoulders"
  ,"Nebenhand": "Off-hand"
  ,"Brust": "Chest"
  ,"Kantor": "Chanter"
  ,"Assassine": "Assassin"
  ,"Kleriker": "Cleric"
  ,"Elementarmagier": "Elementalist"
  ,"Gladiator": "Gladiator"
  ,"Jäger": "Ranger"
  ,"Zauberer": "Sorcerer"
  ,"Templer": "Templar"
  ,"{count} ITEMS": "{count} ITEMS"
  ,"{count} ITEM": "{count} ITEM"
  ,"{count} STÄNDE": "{count} SNAPSHOTS"
  ,"{count} STAND": "{count} SNAPSHOT"
  ,"Nächster Start · {time}": "Next start · {time}"
  ,"{days}T {time}": "{days}d {time}"
  ,"vor {count} Min.": "{count} min ago"
  ,"vor {count} Std.": "{count} hr ago"
  ,"vor {count} Tagen": "{count} days ago"
  ,"Letzter erfolgreicher Abruf: {date}. Automatische Aktualisierung: alle {minutes} Min.": "Last successful fetch: {date}. Automatic refresh: every {minutes} min."
  ,"Charakter „{name}“ wurde auf {server} ({region}) nicht gefunden. Prüfe Schreibweise und Server; das Profil muss öffentlich sein.": "Character \"{name}\" was not found on {server} ({region}). Check the spelling and server; the profile must be public."
  ,"Charakter „{name}“ wurde in {region} nicht gefunden. Prüfe Schreibweise und ob das Profil öffentlich ist.": "Character \"{name}\" was not found in {region}. Check the spelling and whether the profile is public."
  ,"„{name}“ wurde gefunden, aber nicht auf Server „{server}“. Verfügbare Server: {servers}.": "\"{name}\" was found, but not on server \"{server}\". Available servers: {servers}."
  ,"Der Name „{name}“ ist mehrfach vorhanden. Trage den Server ein: {servers}.": "The name \"{name}\" appears more than once. Enter the server: {servers}."
  ,"AION 2 · PROFIL": "AION 2 · PROFILE"
  ,"Deckkraft und Fenstergröße": "Opacity and window size"
  ,"＋ Profil": "＋ Profile"
  ,"Die Werte werden aus dem öffentlichen AION-2-Profil geladen.": "Stats are loaded from the public AION 2 profile."
  ,"Sprache gespeichert. Öffentliche Profildaten werden in der gewählten Sprache aktualisiert …": "Language saved. Public profile data is being refreshed in the selected language …"
  ,"Profildaten in der gewählten Sprache aktualisiert: {count} Profile.": "Profile data refreshed in the selected language: {count} profiles."
  ,"Die Sprache ist gespeichert. Einige Itemnamen werden vom Profildienst möglicherweise nur auf Englisch geliefert.": "The language is saved. The profile service may provide some item names only in English."
  ,"Die Sprache ist gespeichert. Profildaten konnten gerade nicht neu abgerufen werden.": "The language is saved. Profile data could not be refreshed right now."
  ,"Die Programmsprache wurde geändert. Bitte den Profilabruf erneut starten.": "The app language changed. Please run the profile lookup again."
  ,"SERVER · {server}": "SERVER · {server}"
  ,"{className} · Level {level}": "{className} · Level {level}"
  ,"{className} · Level {level} · {server}": "{className} · Level {level} · {server}"
  ,"Einstellungen · Deckkraft und Fenstergröße gespeichert.": "Settings · opacity and window size saved."
  ,"Verlauf der Kampfkraft": "Combat Power history"
  ,"Zeitpunkt": "Date"
  ,"Änderung": "Change"
  ,"Ausrüstungsplatz": "Equipment slot"
  ,"Item": "Item"
  ,"Charakterprofil": "Character profile"
  ,"Noch keine Verlaufsstände gespeichert.": "No history snapshots saved yet."
  ,"Für den ausgewählten Zeitraum liegen noch keine Verlaufswerte vor.": "No history is available for the selected period."
  ,"Der öffentliche Profildienst liefert gerade keine verwendbaren Daten.": "The public profile service is not returning usable data right now."
  ,"Die Charaktersuche von AION 2 hat eine ungültige Antwort gesendet. Versuche es später erneut.": "The AION 2 character search returned an invalid response. Please try again later."
  ,"Im öffentlichen Profil fehlt die Kampfkraft. Versuche es später erneut.": "Combat Power is missing from the public profile. Please try again later."
  ,"Im öffentlichen Profil fehlt das Item-Level. Versuche es später erneut.": "Item Level is missing from the public profile. Please try again later."
  ,"Der Profildienst von AION 2 hat eine ungültige Antwort gesendet. Versuche es später erneut.": "The AION 2 profile service returned an invalid response. Please try again later."
  ,"Der Profildienst von AION 2 antwortet mit HTTP {status}. Versuche es später erneut.": "The AION 2 profile service returned HTTP {status}. Please try again later."
  ,"AION 2 hat die Anfrage abgelehnt (HTTP {status}). Prüfe Region und Server.": "AION 2 rejected the request (HTTP {status}). Check the region and server."
  ,"AION 2 hat zu lange nicht geantwortet. Versuche es in Kürze erneut.": "AION 2 took too long to respond. Please try again shortly."
  ,"Die Verbindung zu AION 2 konnte nicht hergestellt werden. Prüfe deine Internetverbindung und drücke die Taste erneut.": "Could not connect to AION 2. Check your internet connection and try again."
  ,"AION 2 erhält gerade zu viele Anfragen. Warte etwas oder stelle ein längeres Abfrageintervall ein.": "AION 2 is receiving too many requests. Wait a little or choose a longer refresh interval."
  ,"Das gewählte Profil ist nicht mehr abrufbar. Prüfe Name, Region, Server und ob das Profil öffentlich ist.": "The selected profile is no longer available. Check the name, region, server, and whether the profile is public."
  ,"Der Profildienst von AION 2 antwortet mit HTTP {status}. Versuche es später erneut.": "The AION 2 profile service returned HTTP {status}. Please try again later."
  ,"AION 2 hat die Anfrage abgelehnt (HTTP {status}). Prüfe Region und Server.": "AION 2 rejected the request (HTTP {status}). Check the region and server."
  ,"Die Antwort von AION 2 konnte nicht rechtzeitig geladen werden. Versuche es in Kürze erneut.": "The AION 2 response could not be loaded in time. Please try again shortly."
  ,"Der Profildienst von AION 2 hat eine ungültige Antwort gesendet. Versuche es später erneut.": "The AION 2 profile service returned an invalid response. Please try again later."
  ,"Der Profildienst von AION 2 antwortet mit HTTP {status}. Versuche es später erneut.": "The AION 2 profile service returned HTTP {status}. Please try again later."
  ,"Die Charaktersuche lieferte eine ungültige Profilkennung. Versuche es später erneut.": "Character search returned an invalid profile ID. Please try again later."
  ,"Die Detaildaten für dieses Ausrüstungsteil sind nicht verfügbar.": "Details for this equipment item are unavailable."
  ,"Dieses Ausrüstungsteil ist nicht verfügbar.": "This equipment item is unavailable."
  ,"Die Itemwerte konnten nicht geladen werden.": "Item stats could not be loaded."
  ,"Bitte eine WAV-, MP3- oder OGG-Datei wählen.": "Choose a WAV, MP3, or OGG file."
  ,"Der Ton darf höchstens 10 MB groß sein.": "The audio file must be 10 MB or smaller."
  ,"Versionsprüfung wird vorbereitet.": "Preparing version check."
  ,"Updateprüfung nicht verfügbar.": "Update check is unavailable."
  ,"Updateprüfung in der Vorschau nicht verfügbar.": "Update check is unavailable in preview mode."
  ,"Versionsprüfung ist in der installierten Programmversion verfügbar.": "Version checks are available in the installed app."
  ,"Update-Download ist nicht verfügbar.": "Update download is unavailable."
  ,"Das heruntergeladene Update konnte nicht gestartet werden.": "The downloaded update could not be started."
  ,"Profildienst nicht verfügbar.": "Profile service unavailable."
  ,"Profilbild nicht verfügbar.": "Profile picture unavailable."
  ,"Bitte zuerst eine Audiodatei auswählen.": "Choose an audio file first."
  ,"Die Sprache wird sofort für Oberfläche, Items und Kompaktfenster übernommen.": "The language applies immediately to the interface, items, and compact window."
  ,"DATENSTAND · —": "DATA · —"
  ,"SERVER · —": "SERVER · —"
  ,"Wähle ein Profil aus.": "Select a profile."
  ,"Programm-Update": "App update"
  ,"START-HILFE ·": "QUICK START ·"
  ,"Itemwerte werden aus dem öffentlichen AION-2-Profil geladen …": "Loading item stats from the public AION 2 profile …"
  ,"{count} Stand · {range}": "{count} snapshot · {range}"
  ,"{count} Stände · {range}": "{count} snapshots · {range}"
  ,"{count} Ausrüstungsteil aktualisiert": "{count} equipment item updated"
  ,"{count} Ausrüstungsteile aktualisiert": "{count} equipment items updated"
  ,"Profil löschen: {name}": "Delete profile: {name}"
  ,"HTML-Export nicht verfügbar.": "HTML export is unavailable."
  ,"Die Itemwerte konnten nicht geladen werden. Bitte später erneut versuchen.": "Item stats could not be loaded. Please try again later."
  ,"Die Sprache wurde gespeichert. Profildaten konnten gerade nicht neu abgerufen werden.": "The language is saved. Profile data could not be refreshed right now."
  ,"Programm wird neu gestartet …": "Restarting the app …"
  ,"Alle Charaktere": "All characters"
  ,"DEINE GESPEICHERTEN PROFILE": "YOUR SAVED PROFILES"
  ,"Werte und Aktualisierungsstand deiner Charaktere auf einen Blick.": "See your characters' stats and refresh status at a glance."
  ,"Alle aktualisieren": "Refresh all"
  ,"Lege links ein Profil an, um deine Charaktere hier zu sehen.": "Add a profile on the left to see your characters here."
  ,"Server nicht angegeben": "Server not set"
  ,"Wird aktualisiert": "Refreshing"
  ,"Abruf fehlgeschlagen": "Refresh failed"
  ,"Noch kein Abruf": "Not fetched yet"
  ,"Daten veraltet": "Data is stale"
  ,"Aktuell": "Up to date"
  ,"Noch keine Profildaten": "No profile data yet"
  ,"Letzter Abruf · {date}": "Last fetched · {date}"
  ,"Letzter Abruf · noch keiner": "Last fetched · never"
  ,"Profil öffnen": "Open profile"
  ,"Level {level}": "Level {level}"
  ,"Nicht ausgerüstet": "Not equipped"
  ,"+ {count} weitere Ausrüstungsänderungen": "+ {count} more equipment changes"
  ,"Charakter geändert · {name}": "Character changed · {name}"
  ,"Erinnerung · {time}": "Reminder · {time}"
  ,"Das Shugo-Festival beginnt in {time}.": "Shugo Festival begins in {time}."
  ,"Der Dimensionsüberfall beginnt in {time}.": "Dimensional Invasion begins in {time}."
  ,"Der Abyss-Korridor beginnt in {time}.": "Abyss Corridor begins in {time}."
  ,"Standardton": "Default sound"
  ,"Nicht stören": "Do not disturb"
  ,"Nicht stören ist aktiv": "Do not disturb is on"
  ,"Nicht stören ist deaktiviert": "Do not disturb is off"
  ,"Vorwarnungen": "Reminders"
  ,"5 Minuten vorher": "5 minutes before"
  ,"1 Minute vorher": "1 minute before"
  ,"15 Sekunden vorher": "15 seconds before"
  ,"5 Minuten": "5 minutes"
  ,"1 Minute": "1 minute"
  ,"15 Sekunden": "15 seconds"
  ,"Event-Popup": "Event popup"
  ,"Position": "Position"
  ,"Oben rechts": "Top right"
  ,"Oben links": "Top left"
  ,"Unten rechts": "Bottom right"
  ,"Unten links": "Bottom left"
  ,"Oben mittig": "Top center"
  ,"Bildschirm": "Display"
  ,"Bildschirm mit Mauszeiger": "Display with mouse pointer"
  ,"Hauptbildschirm": "Primary display"
  ,"Bildschirm {number}": "Display {number}"
  ,"Größe": "Size"
  ,"Anzeigedauer": "Display duration"
  ,"4 Sekunden": "4 seconds"
  ,"6 Sekunden": "6 seconds"
  ,"8 Sekunden": "8 seconds"
  ,"10 Sekunden": "10 seconds"
  ,"15 Sekunden": "15 seconds"
  ,"Für Popups über dem Spiel den randlosen Fenstermodus verwenden. DND und Ruhezeiten unterdrücken Popup und Ton.": "Use borderless windowed mode for popups over the game. Do not disturb and quiet hours suppress popups and sound."
  ,"Vorwarnungen und Eventstarts folgen dem hinterlegten Zeitplan. Spontane Änderungen werden nicht live abgerufen.": "Reminders and event alerts follow the configured schedule. Spontaneous changes are not fetched live."
  ,"Letzte Profiländerungen": "Recent profile changes"
  ,"Bestätigte Änderungen aus gespeicherten Profilständen": "Confirmed changes from saved profile snapshots"
  ,"Noch keine gespeicherten Profiländerungen.": "No saved profile changes yet."
  ,"Fortschritt je Ausrüstungsplatz": "Progress by equipment slot"
  ,"Erster und letzter gespeicherter Gegenstand je Platz": "First and latest saved item for each slot"
  ,"Für diese Ausrüstung liegen noch nicht genügend bestätigte Stände vor.": "There are not enough confirmed snapshots for this equipment yet."
  ,"Item aus gespeichertem Profil": "Item from saved profile"
  ,"Ziel-Item": "Target item"
  ,"Als Ziel speichern": "Save as target"
  ,"Wähle ein geladenes Profil derselben Klasse als Item-Referenz.": "Choose a loaded profile of the same class as the item reference."
  ,"Referenzprofil wählen": "Choose reference profile"
  ,"Kein passendes Profil mit Ausrüstung": "No matching profile with equipment"
  ,"Item als Ziel wählen": "Choose item as target"
  ,"Keine Itemdaten verfügbar": "No item data available"
  ,"Referenz sind echte Ausrüstungsdaten eines gespeicherten Charakters derselben Klasse. Das ist ein Vergleich, keine automatische BiS-Empfehlung.": "The reference uses actual equipment data from a saved character of the same class. This is a comparison, not an automatic best-in-slot recommendation."
  ,"Für eine belastbare Item-Referenz wird ein anderes gespeichertes Profil derselben Klasse mit geladenen Ausrüstungsdaten benötigt.": "A reliable item reference needs another saved profile of the same class with loaded equipment data."
  ,"Die Charakterklasse ist noch nicht sicher bekannt. Ein Klassenvergleich ist deshalb nicht verfügbar.": "The character class is not confirmed yet, so a same-class comparison is unavailable."
  ,"Ausgerüstet": "Equipped"
  ,"Ziel offen": "Target open"
  ,"ÄNDERUNG": "CHANGE"
  ,"ÄNDERUNGEN": "CHANGES"
};

const locales = Object.freeze({
  de: "de-DE", en: "en-US", fr: "fr-FR", es: "es-ES", it: "it-IT", pl: "pl-PL",
  "pt-BR": "pt-BR", ko: "ko-KR", ja: "ja-JP"
});

export function normalizeLanguage(value) {
  return typeof value === "string" && Object.hasOwn(locales, value) ? value : "de";
}

export function localeTag(language) {
  return locales[normalizeLanguage(language)];
}

export function profileLanguage(language) {
  return normalizeLanguage(language) === "de" ? "de" : "en";
}

export function apiLocale(language) {
  return localeTag(profileLanguage(language));
}

const dictionaries = { en: english, ...translations };
const settingsLabels = {
  "en": {
    "Anzeigen": "Show",
    "Verbergen": "Hide",
    "Frei platzieren": "Custom position",
    "Im DPS-Meter": "In DPS meter"
  },
  "fr": {
    "Anzeigen": "Afficher",
    "Verbergen": "Masquer",
    "Frei platzieren": "Position libre",
    "Im DPS-Meter": "Dans le compteur DPS",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "Deux sources OBS transparentes pour le profil et le DPS.",
    "DPS-Meter Browser-URL": "URL du compteur DPS",
    "DPS-URL kopieren": "Copier l’URL DPS",
    "DPS-Meter-Quelle aktivieren": "Activer la source DPS",
    "DPS-Meter · Live-Vorschau": "DPS · Aperçu en direct",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "Activez OBS et démarrez le compteur DPS pour voir l’aperçu.",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "Ajoutez chaque URL comme source navigateur dans OBS. Gardez BB-AION ouvert ou réduit dans la zone de notification.",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · Aperçu en direct"
  },
  "es": {
    "Anzeigen": "Mostrar",
    "Verbergen": "Ocultar",
    "Frei platzieren": "Posición libre",
    "Im DPS-Meter": "En el medidor DPS",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "Dos fuentes transparentes de OBS para el perfil y el DPS.",
    "DPS-Meter Browser-URL": "URL del medidor DPS",
    "DPS-URL kopieren": "Copiar URL DPS",
    "DPS-Meter-Quelle aktivieren": "Activar fuente DPS",
    "DPS-Meter · Live-Vorschau": "DPS · Vista previa",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "Activa la fuente OBS e inicia el medidor DPS para ver la vista previa.",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "Añade cada URL como fuente de navegador en OBS. Mantén BB-AION abierto o en la bandeja del sistema.",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · Vista previa"
  },
  "it": {
    "Anzeigen": "Mostra",
    "Verbergen": "Nascondi",
    "Frei platzieren": "Posizione libera",
    "Im DPS-Meter": "Nel misuratore DPS",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "Due sorgenti OBS trasparenti per profilo e DPS.",
    "DPS-Meter Browser-URL": "URL misuratore DPS",
    "DPS-URL kopieren": "Copia URL DPS",
    "DPS-Meter-Quelle aktivieren": "Attiva sorgente DPS",
    "DPS-Meter · Live-Vorschau": "DPS · Anteprima",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "Attiva la sorgente OBS e avvia il misuratore DPS per vedere l’anteprima.",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "Aggiungi ogni URL come sorgente browser in OBS. Lascia BB-AION aperto o nell’area di notifica.",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · Anteprima"
  },
  "pl": {
    "Anzeigen": "Pokaż",
    "Verbergen": "Ukryj",
    "Frei platzieren": "Dowolna pozycja",
    "Im DPS-Meter": "W mierniku DPS",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "Dwa przezroczyste źródła OBS dla profilu i DPS.",
    "DPS-Meter Browser-URL": "Adres miernika DPS",
    "DPS-URL kopieren": "Kopiuj adres DPS",
    "DPS-Meter-Quelle aktivieren": "Włącz źródło DPS",
    "DPS-Meter · Live-Vorschau": "DPS · Podgląd",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "Włącz źródło OBS i uruchom miernik DPS, aby zobaczyć podgląd.",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "Dodaj każdy adres jako źródło przeglądarki w OBS. Pozostaw BB-AION otwarty lub w zasobniku.",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · Podgląd"
  },
  "pt-BR": {
    "Anzeigen": "Mostrar",
    "Verbergen": "Ocultar",
    "Frei platzieren": "Posição livre",
    "Im DPS-Meter": "No medidor de DPS",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "Duas fontes transparentes do OBS para perfil e DPS.",
    "DPS-Meter Browser-URL": "URL do medidor DPS",
    "DPS-URL kopieren": "Copiar URL DPS",
    "DPS-Meter-Quelle aktivieren": "Ativar fonte DPS",
    "DPS-Meter · Live-Vorschau": "DPS · Prévia",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "Ative a fonte OBS e inicie o medidor DPS para ver a prévia.",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "Adicione cada URL como fonte de navegador no OBS. Mantenha BB-AION aberto ou na área de notificação.",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · Prévia"
  },
  "ko": {
    "Anzeigen": "표시",
    "Verbergen": "숨기기",
    "Frei platzieren": "자유 배치",
    "Im DPS-Meter": "DPS 미터에 표시",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "프로필과 DPS를 별도의 투명 OBS 소스로 표시합니다.",
    "DPS-Meter Browser-URL": "DPS 미터 URL",
    "DPS-URL kopieren": "DPS URL 복사",
    "DPS-Meter-Quelle aktivieren": "DPS 소스 활성화",
    "DPS-Meter · Live-Vorschau": "DPS · 실시간 미리보기",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "OBS 소스를 켜고 DPS 미터를 시작하세요.",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "각 URL을 OBS 브라우저 소스로 추가하세요. BB-AION을 열어 두거나 트레이에서 실행하세요.",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · 실시간 미리보기"
  },
  "ja": {
    "Anzeigen": "表示",
    "Verbergen": "隠す",
    "Frei platzieren": "自由配置",
    "Im DPS-Meter": "DPSメーター内",
    "Profilfenster und DPS-Meter als getrennte transparente Browser-Quellen für OBS bereitstellen.": "プロフィールとDPSを個別の透明なOBSソースとして表示します。",
    "DPS-Meter Browser-URL": "DPSメーターURL",
    "DPS-URL kopieren": "DPS URLをコピー",
    "DPS-Meter-Quelle aktivieren": "DPSソースを有効化",
    "DPS-Meter · Live-Vorschau": "DPS · プレビュー",
    "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen.": "OBSソースを有効にしてDPSメーターを起動してください。",
    "Für Profilfenster und DPS-Meter in OBS jeweils eine Browser-Quelle anlegen und die passende URL einfügen. Beide Quellen laufen nur lokal auf diesem PC. BB-AION 2 Stats muss geöffnet sein oder im Infobereich weiterlaufen.": "各URLをOBSのブラウザソースとして追加してください。BB-AIONは開いたままかトレイで実行してください。",
    "DPS-Browser-Quelle auf {width} × {height} px einstellen.": "DPS · {width} × {height} px",
    "DPS-Meter OBS-Live-Vorschau": "DPS · プレビュー"
  }
};
for (const [lang, labels] of Object.entries(settingsLabels)) Object.assign(dictionaries[lang], labels);
const meterLabels = {
  "fr": {
    "DPS-Meter": "Compteur DPS",
    "DPS-Meter starten": "Démarrer le compteur",
    "DPS-Meter stoppen": "Arrêter le compteur",
    "DPS-Meter läuft.": "Compteur actif.",
    "DPS-Meter ist ausgeschaltet.": "Compteur arrêté.",
    "Status wird geprüft …": "Vérification…",
    "DPS-OBS-URL kopiert.": "URL DPS copiée.",
    "DPS-OBS-URL konnte nicht kopiert werden.": "Échec de la copie.",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "Activez la source OBS.",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "Source DPS désactivée dans OBS.",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "Les combats restent sur ce PC. Windows demande les droits administrateur au démarrage.",
    "KLASSENEMPFEHLUNG": "CONSEIL DE CLASSE",
    "ⓘ Hilfe": "ⓘ Aide",
    "VORHANDEN": "PRÉSENT",
    "TEILWEISE": "PARTIEL",
    "FEHLT": "ABSENT",
    "KEINE DATEN": "AUCUNE DONNÉE"
  },
  "es": {
    "DPS-Meter": "Medidor DPS",
    "DPS-Meter starten": "Iniciar medidor",
    "DPS-Meter stoppen": "Detener medidor",
    "DPS-Meter läuft.": "Medidor activo.",
    "DPS-Meter ist ausgeschaltet.": "Medidor apagado.",
    "Status wird geprüft …": "Comprobando…",
    "DPS-OBS-URL kopiert.": "URL DPS copiada.",
    "DPS-OBS-URL konnte nicht kopiert werden.": "Error al copiar.",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "Activa la fuente OBS.",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "Fuente DPS desactivada en OBS.",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "Los datos de combate permanecen en el PC. Windows pide permisos de administrador al iniciar.",
    "KLASSENEMPFEHLUNG": "RECOMENDACIÓN DE CLASE",
    "ⓘ Hilfe": "ⓘ Ayuda",
    "VORHANDEN": "PRESENTE",
    "TEILWEISE": "PARCIAL",
    "FEHLT": "FALTA",
    "KEINE DATEN": "SIN DATOS"
  },
  "it": {
    "DPS-Meter": "Misuratore DPS",
    "DPS-Meter starten": "Avvia misuratore",
    "DPS-Meter stoppen": "Ferma misuratore",
    "DPS-Meter läuft.": "Misuratore attivo.",
    "DPS-Meter ist ausgeschaltet.": "Misuratore spento.",
    "Status wird geprüft …": "Verifica…",
    "DPS-OBS-URL kopiert.": "URL DPS copiato.",
    "DPS-OBS-URL konnte nicht kopiert werden.": "Copia non riuscita.",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "Attiva la sorgente OBS.",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "Sorgente DPS disattivata in OBS.",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "I dati di combattimento restano sul PC. Windows richiede i privilegi di amministratore per l'avvio.",
    "KLASSENEMPFEHLUNG": "CONSIGLIO DI CLASSE",
    "ⓘ Hilfe": "ⓘ Aiuto",
    "VORHANDEN": "PRESENTE",
    "TEILWEISE": "PARZIALE",
    "FEHLT": "MANCANTE",
    "KEINE DATEN": "NESSUN DATO"
  },
  "pl": {
    "DPS-Meter": "Miernik DPS",
    "DPS-Meter starten": "Uruchom miernik",
    "DPS-Meter stoppen": "Zatrzymaj miernik",
    "DPS-Meter läuft.": "Miernik działa.",
    "DPS-Meter ist ausgeschaltet.": "Miernik wyłączony.",
    "Status wird geprüft …": "Sprawdzanie…",
    "DPS-OBS-URL kopiert.": "Skopiowano adres DPS.",
    "DPS-OBS-URL konnte nicht kopiert werden.": "Nie można skopiować adresu.",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "Włącz źródło OBS.",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "Źródło DPS wyłączone w OBS.",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "Dane walk pozostają na komputerze. Windows wymaga uprawnień administratora przy uruchamianiu.",
    "KLASSENEMPFEHLUNG": "ZALECENIA KLASY",
    "ⓘ Hilfe": "ⓘ Pomoc",
    "VORHANDEN": "OBECNE",
    "TEILWEISE": "CZĘŚCIOWO",
    "FEHLT": "BRAK",
    "KEINE DATEN": "BRAK DANYCH"
  },
  "pt-BR": {
    "DPS-Meter": "Medidor DPS",
    "DPS-Meter starten": "Iniciar medidor",
    "DPS-Meter stoppen": "Parar medidor",
    "DPS-Meter läuft.": "Medidor ativo.",
    "DPS-Meter ist ausgeschaltet.": "Medidor desligado.",
    "Status wird geprüft …": "Verificando…",
    "DPS-OBS-URL kopiert.": "URL DPS copiada.",
    "DPS-OBS-URL konnte nicht kopiert werden.": "Falha ao copiar.",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "Ative a fonte OBS.",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "Fonte DPS desativada no OBS.",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "Os dados de combate ficam no PC. O Windows solicita privilégios de administrador ao iniciar.",
    "KLASSENEMPFEHLUNG": "RECOMENDAÇÃO DE CLASSE",
    "ⓘ Hilfe": "ⓘ Ajuda",
    "VORHANDEN": "PRESENTE",
    "TEILWEISE": "PARCIAL",
    "FEHLT": "AUSENTE",
    "KEINE DATEN": "SEM DADOS"
  },
  "ko": {
    "DPS-Meter": "DPS 미터",
    "DPS-Meter starten": "DPS 미터 시작",
    "DPS-Meter stoppen": "DPS 미터 중지",
    "DPS-Meter läuft.": "실행 중",
    "DPS-Meter ist ausgeschaltet.": "꺼짐",
    "Status wird geprüft …": "확인 중…",
    "DPS-OBS-URL kopiert.": "DPS URL 복사 완료",
    "DPS-OBS-URL konnte nicht kopiert werden.": "복사 실패",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "OBS 소스를 켜세요.",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "OBS에서 DPS 소스가 꺼져 있습니다.",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "전투 데이터는 PC에 저장됩니다. 시작 시 Windows 관리자 권한이 필요합니다.",
    "KLASSENEMPFEHLUNG": "직업 추천",
    "ⓘ Hilfe": "ⓘ 도움말",
    "VORHANDEN": "보유",
    "TEILWEISE": "일부",
    "FEHLT": "없음",
    "KEINE DATEN": "데이터 없음"
  },
  "ja": {
    "DPS-Meter": "DPSメーター",
    "DPS-Meter starten": "計測開始",
    "DPS-Meter stoppen": "計測停止",
    "DPS-Meter läuft.": "起動中",
    "DPS-Meter ist ausgeschaltet.": "停止中",
    "Status wird geprüft …": "確認中…",
    "DPS-OBS-URL kopiert.": "DPS URLをコピーしました。",
    "DPS-OBS-URL konnte nicht kopiert werden.": "コピーできませんでした。",
    "Bitte zuerst die OBS-Browser-Quelle aktivieren.": "OBSソースを有効にしてください。",
    "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.": "OBSのDPSソースが無効です。",
    "AION-2-Kampfdaten bleiben lokal. Windows fragt beim Starten nach Administratorrechten.": "戦闘データはPC内に保存されます。起動にはWindowsの管理者権限が必要です。",
    "KLASSENEMPFEHLUNG": "クラス推奨",
    "ⓘ Hilfe": "ⓘ ヘルプ",
    "VORHANDEN": "あり",
    "TEILWEISE": "一部",
    "FEHLT": "なし",
    "KEINE DATEN": "データなし"
  }
};
for (const [lang, labels] of Object.entries(meterLabels)) Object.assign(dictionaries[lang], labels);
// Fills gaps only: what a language already says stays.
for (const [lang, texts] of Object.entries(petTranslations)) dictionaries[lang] = { ...texts, ...dictionaries[lang] };
const templateKeys = [...new Set(Object.values(dictionaries).flatMap(Object.keys))]
  .filter(source => source.includes("{"))
  .sort((left, right) => right.length - left.length);
const templateEntries = templateKeys.map(function(source) {
  const keys = [];
  const expression = new RegExp("^" + source.split(/(\{\w+\})/g).map(function(part) {
    const match = /^\{(\w+)\}$/.exec(part);
    if (match) { keys.push(match[1]); return "(.+?)"; }
    return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("") + "$");
  return { source, expression, keys };
});

function fillTemplate(text, values) {
  return text.replace(/\{(\w+)\}/g, (_match, key) => String(values[key] ?? ""));
}

export function t(language, germanText, values = {}) {
  const lang = normalizeLanguage(language);
  if (lang === "de") return fillTemplate(germanText, values);
  const dictionary = dictionaries[lang];
  const getTranslation = source => (Object.hasOwn(dictionary ?? {}, source) ? dictionary[source] : null)
    ?? (dictionary && Object.hasOwn(english, source) ? english[source] : null);
  const exact = getTranslation(germanText);
  if (exact) return fillTemplate(exact, values);
  if (dictionary) {
    for (const { source, expression, keys } of templateEntries) {
      const match = expression.exec(germanText);
      if (!match) continue;
      const translated = getTranslation(source);
      if (translated) return fillTemplate(translated, Object.fromEntries(keys.map((key, index) => [key, match[index + 1]])));
    }
  }
  return fillTemplate(germanText, values);
}

export function regionLabel(region, language) {
  const values = {
    eu: "EUROPA", nae: "NA OST", naw: "NA WEST", la: "SÜDAMERIKA", as: "ASIEN"
  };
  return t(language, values[region] || values.eu);
}

const originalText = new WeakMap();
const originalAttributes = new WeakMap();
const observers = new WeakMap();
const rootLanguages = new WeakMap();

export function applyStaticTranslations(root, language) {
  const lang = normalizeLanguage(language);
  if (!root) return;
  const documentRoot = root.nodeType === 9 ? root : root.ownerDocument;
  rootLanguages.set(root, lang);
  if (documentRoot?.documentElement) documentRoot.documentElement.lang = lang;
  const translateNode = function(node) {
    if (node.parentElement?.closest("[data-no-translate]")) return;
    const current = node.nodeValue || "";
    let state = originalText.get(node);
    if (!state || current !== state.output) state = { source: current, output: current };
    const source = state.source;
    const trimmed = source.trim();
    if (!trimmed) return;
    const leading = source.slice(0, source.length - source.trimStart().length);
    const trailing = source.slice(source.trimEnd().length);
    const translated = leading + t(rootLanguages.get(root) || lang, trimmed) + trailing;
    if (node.nodeValue !== translated) node.nodeValue = translated;
    state.output = translated;
    originalText.set(node, state);
  };
  const translateTree = function(parent) {
    if (parent.nodeType === 3) { translateNode(parent); return; }
    const walker = documentRoot.createTreeWalker(parent, NodeFilter.SHOW_TEXT, {
      acceptNode: function(node) {
        return node.parentElement?.closest("[data-no-translate], script, style, textarea, input")
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) translateNode(node);
  };
  translateTree(root);
  const elements = root.querySelectorAll ? Array.from(root.querySelectorAll("*")) : [];
  if (root.nodeType === 1) elements.unshift(root);
  const translateAttribute = function(element, name) {
    if (!element.hasAttribute(name)) return;
    if (element.closest?.("[data-no-translate]")) return;
    const attrs = originalAttributes.get(element) || {};
    const current = element.getAttribute(name) || "";
    let state = attrs[name];
    if (!state || current !== state.output) state = { source: current, output: current };
    const value = t(rootLanguages.get(root) || lang, state.source);
    if (current !== value) element.setAttribute(name, value);
    state.output = value;
    attrs[name] = state;
    originalAttributes.set(element, attrs);
  };
  for (const element of elements) {
    for (const name of ["placeholder", "title", "aria-label"]) {
      translateAttribute(element, name);
    }
  }
  if (!observers.has(root) && typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(function(records) {
      for (const record of records) {
        if (record.type === "attributes") translateAttribute(record.target, record.attributeName);
        else if (record.type === "characterData") translateNode(record.target);
        else for (const node of record.addedNodes) {
          translateTree(node);
          const addedElements = node.nodeType === 1 ? [node, ...node.querySelectorAll("*")] : [];
          for (const element of addedElements) {
            for (const name of ["placeholder", "title", "aria-label"]) translateAttribute(element, name);
          }
        }
      }
    });
    observer.observe(root, { childList: true, subtree: true, attributes: true, characterData: true, attributeFilter: ["placeholder", "title", "aria-label"] });
    observers.set(root, observer);
  }
}
