# Änderungsprotokoll
## 2.1.4 – Hotfix: DPS-Einstellungen und Pet-Liste

- Die Schalter in den DPS-Einstellungen lassen sich wieder umlegen, auch „Schwebende Zahlen anzeigen“. In 2.1.3 fing das neue Fragezeichen die Klicks ab.
- Die vollständige Pet-Liste wird sofort übernommen, wenn das Spiel sie schickt. Bisher ging sie verloren, solange der Charaktername noch nicht bekannt war, und die Pets aktualisierten sich erst nach einem Kill.
- Die lokalen Versionshinweise stehen in [release-notes/v2.1.4.md](release-notes/v2.1.4.md).

## 2.1.3 – Neuer Kampfbericht, 15 Designs und eingebaute Hilfe

- Kampfdetails neu aufgebaut: Kennzahlen im Kopf und die Bereiche Übersicht, Skills, Verlauf & Buffs, Tode und Vergleich.
- „Das fällt auf“ nennt nicht gebrochene Taumelleisten, Pausen, Tode und den stärksten Skill und führt per Klick zur Stelle.
- Über die Schadenskurve ziehen wertet nur diesen Abschnitt aus.
- Tode: letzte Monstertreffer der 10 Sekunden davor (für Kämpfe ab 2.1.3), geschätzter Schadensverlust, Sprung zum Zeitpunkt.
- Vergleich mit früheren Kämpfen gegen denselben Boss oder zwischen zwei Spielern. Eigene Notizen und Marken, wählbare Spalten.
- Sechs neue Designs: Sternennebel, Terminal, Chronik, Schmiede, Kirschblüte und Klartext, auch für die OBS-Quelle.
- Die sechs älteren Designs sind neu gezeichnet: Abgrundblau, Shugo-Relikt, Dimensionsriss, Ewiger Frost, Smaragdtempel und Karmesinrot haben eigene Rahmen, Muster und Balken. Einstellungen, Verlauf und Kampfbericht übernehmen sie.
- Drei neue Designs mit eigenen Figuren: Sturmfuchs (Volta), Mottenlaterne (Luma) und Quallenriff (Quilla).
- Pet-Radar und Pet-Karte tragen dasselbe Design wie das DPS-Meter und wechseln sofort mit.
- Wer als Farbschema „Klassenfarben“ wählt, sieht sie jetzt in jedem Design.
- Hilfe in den DPS-Einstellungen: Fragezeichen mit Erklärung, Suche über alle Seiten, Seite „Hilfe“ mit häufigen Fragen.
- Skills des Faustkämpfers hießen in Deutsch, Französisch, Spanisch, Portugiesisch und Russisch „???“. Sie zeigen jetzt den englischen Namen.
- Die lokalen Versionshinweise stehen in [release-notes/v2.1.3.md](release-notes/v2.1.3.md).

## 2.1.2 – Pet-Radar ohne Meterangaben

- Meter- und Richtungsangaben sind aus dem Pet-Radar, dem Favoriten-Alarm und der Karte entfernt, weil sie nicht zuverlässig stimmten.
- Ein Klick auf ein Pet im Radar zeigt wie bisher seine Spawnpunkte auf der Karte.
- Das Radar sortiert nach fehlenden Seelen oder Fortschritt statt nach Entfernung. Favoriten und Pets mit Monstern in der Nähe stehen oben.
- Die lokalen Versionshinweise stehen in [release-notes/v2.1.2.md](release-notes/v2.1.2.md).

## 2.1.1 – Farmhilfe, Favoriten-Alarm und voller Verlauf

- „Was lohnt sich jetzt?“ in der Pet-Sammlung: je Gebiet die Pets, die am schnellsten fertig sind (fehlende Seelen im Verhältnis zu den Spawns). Startet mit dem zuletzt besuchten Gebiet.
- Favoriten-Alarm: Ton und Hinweis im Pet-Radar, sobald ein Monster eines unfertigen Favoriten in der Nähe ist. Beachtet Lautstärke, „Nicht stören“ und Ruhezeiten, abschaltbar.
- Der Verlauf endet nicht mehr nach 365 Einträgen. Die letzten 30 Tage bleiben vollständig, ältere Tage behalten ihren letzten Stand und jede Ausrüstungsänderung.
- `settings.json` ist deutlich kleiner (im Test 8 MB → 0,24 MB), Speichern geht entsprechend schneller. Die bisherige Datei bleibt einmalig als `settings.vor-2.1.1.json` erhalten.
- Pet-Bereich, DPS-Meter-Schalter, Seelenbindung und Profilverlauf in allen neun Sprachen.
- Die lokalen Versionshinweise stehen in [release-notes/v2.1.1.md](release-notes/v2.1.1.md).

## 2.1.0 – Pet-Radar, Pet-Sammlung und sichere Profile

- Pet-Radar als eigenes Overlay: Fortschritt, fehlende Seelen und passende Monster mit Entfernung und Richtung. Größe, Schrift, Deckkraft, Fixierung und Klickdurchlass sind einstellbar.
- Das Radar listet auch die übrigen Pets des Gebiets, sortiert nach ungefährer Entfernung.
- Klick auf ein Pet öffnet eine Karte mit den echten Gebietskarten von Verteron, Altgard und Reshanta, komplett lokal: rote Punkte für Spawnpunkte, ein blauer Punkt für dich.
- „DPS-Meter stoppen“ schließt das DPS-Meter ohne Windows-Abfrage.
- Monster in der Nähe werden wieder erkannt, auch wenn das Spiel das Format der Meldung ändert.
- Entfernung, Richtung und Karte laufen fortlaufend mit. Zwischen den Positionsmeldungen des Spiels wird geschätzt und so gekennzeichnet.
- Echte Pet-Porträts, bei Bedarf vom Bildserver von NCSOFT geladen und lokal gespeichert (abschaltbar).
- Neuer Bereich „Pet-Sammlung“ mit Suche, Filtern, Fundorten, Favoriten, Farmzielen und Farming-Session.
- Stufen und Seelen stammen ausschließlich aus Daten, die das DPS-Meter ohnehin liest. Unbekannte und ältere Werte sind gekennzeichnet. Sammlungen sind nach Server und Konto getrennt.
- Profile, Notizen und Ziele: automatische Sicherungen und Wiederherstellung bei beschädigter `settings.json`. Eine gesperrte Datei wird nie überschrieben.
- Speichervorgänge überschreiben sich nicht mehr gegenseitig. Die Einstellungen werden nicht mehr jede Sekunde neu von der Festplatte gelesen.
- `npm start` verwendet `bb-aion-2-stats-dps.exe` statt der alten `a2tools-dps-meter.exe`.
- Reiter ragen unten nicht mehr in den Event-Zeitplan.
- Die lokalen Versionshinweise stehen in [release-notes/v2.1.0.md](release-notes/v2.1.0.md).

## 2.0.10 – Kampfbericht und Buff-Analyse

- Lokaler Entwicklungsstand, in 2.1.0 enthalten: [release-notes/v2.0.10.md](release-notes/v2.0.10.md).

## 2.0.9 – Kampfverlauf-Übersicht

- Der Kampfverlauf fasst Kampfdauer, Gruppen-DPS, Gruppen-HPS, erlittenen Schaden und erlittenen DPS übersichtlich zusammen.
- Eine aufklappbare Todesübersicht zeigt aufgezeichnete Zeitpunkte und Wiederbelebungsdauer. Buffs bleiben über die bestehende Zeitachse pro Gruppenmitglied einsehbar.
- Die Übersicht nutzt die verfügbare Breite neben dem Bossverlauf. Werte und Beschriftungen werden in der ausgewählten App-Sprache angezeigt.
- Nicht erfasste Werte bleiben als „—“ gekennzeichnet.
- Neue lokale Kampfaufzeichnungen speichern vollständige Spielernamen. Bereits maskierte ältere Aufzeichnungen bleiben unverändert.
- Die lokalen Versionshinweise stehen in [release-notes/v2.0.9.md](release-notes/v2.0.9.md).

## 2.0.8 – PvP-Tracker und Heilalarm

- Eigenständiger, verschiebbarer PvP-Tracker mit Sitzungs-Kills, Assists, Toden, erfassten Abyss-Punkten und letztem Todesrückblick.
- Optionaler Heilalarm zeigt Gruppen-HP im DPS-Meter, wenn ein Kleriker erkannt wird.
- Der vollständige Changelog in 14 Sprachen steht in den [Release-Notizen zu Version 2.0.8](release-notes/v2.0.8.md).

## 2.0.6 – OBS-Anzeigen und FPS

- „Was ist neu?“ öffnet sich nach einem Update automatisch im Stats-Board und lässt sich später in den Einstellungen erneut öffnen.
- OD-Energie und Enrage können in OBS getrennt ein- und ausgeblendet werden. Die Taumelanzeige folgt der DPS-Meter-Einstellung und zeigt echte 0-%-Werte korrekt an.
- Die Spiel-FPS können optional neben dem Ping angezeigt werden.

<details>
<summary>English</summary>

- “What’s new?” opens in the Stats Board after an update and can be reopened from Settings.
- OD energy and enrage can be toggled separately in OBS. Stagger follows the DPS meter setting and correctly shows actual 0% values.
- Game FPS can optionally appear beside ping.

</details>

<details>
<summary>Français</summary>

- « Nouveautés » s’ouvre dans le tableau de bord après une mise à jour et peut être rouvert depuis les paramètres.
- L’énergie OD et la rage peuvent être activées séparément dans OBS. La jauge de déséquilibre suit le réglage du compteur DPS et affiche correctement les valeurs réelles de 0 %.
- Les FPS du jeu peuvent être affichés à côté du ping.

</details>

<details>
<summary>Español</summary>

- «Novedades» se abre en el panel tras una actualización y se puede volver a abrir desde Ajustes.
- La energía OD y la furia se pueden activar por separado en OBS. El desequilibrio sigue el ajuste del medidor DPS y muestra correctamente los valores reales de 0 %.
- Las FPS del juego se pueden mostrar junto al ping.

</details>

<details>
<summary>Italiano</summary>

- «Novità» si apre nel pannello dopo un aggiornamento e può essere riaperto dalle impostazioni.
- L’energia OD e la furia si possono attivare separatamente in OBS. Lo stordimento segue l’impostazione del misuratore DPS e mostra correttamente i valori reali dello 0 %.
- Gli FPS del gioco possono essere mostrati accanto al ping.

</details>

<details>
<summary>Polski</summary>

- „Co nowego?” otwiera się w panelu po aktualizacji i można to ponownie otworzyć w ustawieniach.
- Energię OD i szał można włączać osobno w OBS. Pasek zachwiania korzysta z ustawienia miernika DPS i poprawnie pokazuje rzeczywiste wartości 0%.
- FPS gry można wyświetlać obok pingu.

</details>

<details>
<summary>Português (Brasil)</summary>

- “Novidades” abre no painel após uma atualização e pode ser reaberto nas configurações.
- A energia OD e a fúria podem ser ativadas separadamente no OBS. A barra de desequilíbrio segue a configuração do medidor DPS e mostra corretamente valores reais de 0%.
- O FPS do jogo pode aparecer ao lado do ping.

</details>

<details>
<summary>한국어</summary>

- 업데이트 후 대시보드에서 ‘새로운 기능’을 표시하며 설정에서 다시 열 수 있습니다.
- OBS에서 OD 에너지와 광폭화를 각각 켜고 끌 수 있습니다. 무력화 표시는 DPS 미터 설정을 따르며 실제 0% 값을 올바르게 표시합니다.
- 게임 FPS를 핑 옆에 선택적으로 표시할 수 있습니다.

</details>

<details>
<summary>日本語</summary>

- アップデート後にダッシュボードで「新機能」を表示し、設定から再度開けます。
- OBSでODエネルギーと暴走を個別に切り替えられます。よろけ表示はDPSメーターの設定に従い、実際の0%を正しく表示します。
- ゲームのFPSをPingの横に表示できます。

</details>

## 2.0.5 – OD-Energie im DPS-Meter

- Das DPS-Meter zeigt die OD-Energie unter dem Servernamen neben dem Ping an. Die Anzeige ist standardmäßig aktiv und passt sich allen sechs Themes an.
- Die Werte aktualisieren sich automatisch. 495 (+20) bedeutet 495 Basisenergie und 20 aufgeladene Energie. Bis ein aktueller Wert vorliegt, erscheint der letzte gespeicherte Stand für denselben Charakter und Server abgedunkelt.

<details>
<summary>English</summary>

- The DPS meter shows OD energy below the server name next to ping. It is on by default and matches all six themes.
- Values update automatically. 495 (+20) means 495 base energy and 20 charged energy. Until live data arrives, the last saved value for the same character and server appears dimmed.

</details>

<details>
<summary>Français</summary>

- Le compteur DPS affiche l’énergie OD sous le nom du serveur, à côté du ping. Activé par défaut, cet affichage s’adapte aux six thèmes.
- Les valeurs se mettent à jour automatiquement. 495 (+20) indique 495 points de base et 20 points rechargés. En attendant les données en direct, la dernière valeur enregistrée pour ce personnage sur ce serveur apparaît en grisé.

</details>

<details>
<summary>Español</summary>

- El medidor de DPS muestra la energía OD bajo el nombre del servidor, junto al ping. La opción está activa por defecto y se adapta a los seis temas.
- Los valores se actualizan automáticamente. 495 (+20) indica 495 puntos de energía base y 20 de energía recargada. Hasta recibir datos en directo, se atenúa el último valor guardado para ese personaje y servidor.

</details>

<details>
<summary>Italiano</summary>

- Il misuratore DPS mostra l’energia OD sotto il nome del server, accanto al ping. La funzione è attiva per impostazione predefinita e si adatta a tutti e sei i temi.
- I valori si aggiornano automaticamente. 495 (+20) indica 495 punti di energia base e 20 di energia ricaricata. In attesa dei dati in tempo reale, l’ultimo valore salvato per lo stesso personaggio e server appare attenuato.

</details>

<details>
<summary>Polski</summary>

- Miernik DPS pokazuje energię OD pod nazwą serwera obok pingu. Funkcja jest domyślnie włączona i pasuje do wszystkich sześciu motywów.
- Wartości aktualizują się automatycznie. 495 (+20) oznacza 495 punktów energii podstawowej i 20 doładowanej. Do czasu odebrania bieżących danych ostatnia wartość zapisana dla tej postaci na tym serwerze jest przyciemniona.

</details>

<details>
<summary>Português (Brasil)</summary>

- O medidor de DPS mostra a energia OD abaixo do nome do servidor, ao lado do ping. A opção vem ativada e se adapta aos seis temas.
- Os valores são atualizados automaticamente. 495 (+20) indica 495 pontos de energia básica e 20 de energia recarregada. Até a chegada dos dados ao vivo, o último valor salvo para o mesmo personagem e servidor aparece com brilho reduzido.

</details>

<details>
<summary>한국어</summary>

- DPS 미터에서 서버 이름 아래 핑 옆에 OD 에너지가 표시됩니다. 기본으로 활성화되며 6가지 테마에 모두 적용됩니다.
- 수치는 자동으로 갱신됩니다. 495 (+20)은 기본 에너지 495와 충전 에너지 20을 뜻합니다. 실시간 데이터가 도착할 때까지 같은 서버의 해당 캐릭터에 저장된 마지막 수치가 흐리게 표시됩니다.

</details>

<details>
<summary>日本語</summary>

- DPSメーターのサーバー名の下、Pingの横にODエネルギーを表示します。初期設定で有効になっており、全6テーマに対応しています。
- 数値は自動更新されます。495 (+20) は基本エネルギー495とチャージ分20を表します。最新データを受信するまでは、同じサーバーの同じキャラクターで最後に保存した値を薄く表示します。

</details>

## 2.0.4 – Boss-Enrage-Anzeige und breiteres DPS-Meter

- Zeigt bei unterstützten Bossen Enrage-Countdown, geschätzte Restzeit bis zum Sieg und Zeitpuffer. Die Anzeige nutzt bekannte Boss- und Schwierigkeits-IDs. Unbekannte Zeiten werden nicht geschätzt.
- Die Siegzeit-Schätzung wertet den beobachteten Boss-HP-Verlauf aus. Warnfarben zeigen an, ob der geschätzte Sieg vor, nahe oder nach dem Enrage liegt.
- Die Bossanzeige ist in der Vorschau der Theme-Auswahl sichtbar und folgt dem aktiven Theme.
- Das DPS-Meter lässt sich breiter ziehen, ohne rechts über den verfügbaren Bildschirmbereich hinauszuragen.

<details>
<summary>English</summary>

- Supported bosses show an enrage countdown, estimated time to defeat, and remaining time buffer. Data is matched by known boss and difficulty IDs. Unknown timers are left unspecified.
- The estimated clear time uses observed boss HP changes. Warning colors indicate whether the estimated defeat is before, near, or after enrage.
- The boss panel is previewed in the theme selector and follows the active theme.
- The DPS meter can be resized wider while staying within the available screen area.

</details>

<details>
<summary>Français</summary>

- Pour les boss pris en charge, affiche le compte à rebours avant l’enrage, le temps estimé avant la victoire et la marge restante. Les données correspondent aux identifiants connus du boss et de la difficulté. Aucun délai n’est inventé pour les boss inconnus.
- L’estimation de victoire utilise l’évolution observée des PV du boss. Les couleurs indiquent si la victoire estimée est prévue avant, près ou après l’enrage.
- Le panneau du boss apparaît dans l’aperçu des thèmes et suit le thème actif.
- Le compteur DPS peut être élargi tout en restant dans la zone disponible de l’écran.

</details>

<details>
<summary>Español</summary>

- En los jefes compatibles, muestra la cuenta atrás para el enrage, el tiempo estimado para derrotarlo y el margen restante. Los datos se vinculan mediante los identificadores conocidos del jefe y la dificultad. No se inventan tiempos para jefes desconocidos.
- La estimación de victoria utiliza los cambios observados en la vida del jefe. Los colores indican si la derrota estimada será antes, cerca o después del enrage.
- El panel del jefe aparece en la vista previa de temas y sigue el tema activo.
- El medidor DPS se puede ensanchar sin salir del espacio disponible en pantalla.

</details>

<details>
<summary>Italiano</summary>

- Per i boss supportati mostra il conto alla rovescia all’enrage, il tempo stimato per sconfiggerli e il margine residuo. I dati corrispondono agli ID noti di boss e difficoltà. Per i boss sconosciuti non vengono inventati timer.
- La stima della vittoria usa le variazioni osservate degli HP del boss. I colori indicano se la vittoria stimata arriverà prima, vicino o dopo l’enrage.
- Il pannello del boss è visibile nell’anteprima dei temi e segue il tema attivo.
- Il misuratore DPS può essere allargato restando nell’area disponibile dello schermo.

</details>

<details>
<summary>Polski</summary>

- Przy obsługiwanych bossach wyświetla odliczanie do enrage, szacowany czas pokonania oraz pozostały zapas czasu. Dane są dopasowywane według znanych identyfikatorów bossa i poziomu trudności. Nieznane czasy nie są zgadywane.
- Szacowany czas pokonania wykorzystuje zaobserwowane zmiany HP bossa. Kolory ostrzeżeń wskazują, czy przewidywane zwycięstwo nastąpi przed enrage, blisko niego czy po nim.
- Panel bossa jest widoczny w podglądzie motywów i dopasowuje się do aktywnego motywu.
- Miernik DPS można poszerzyć, pozostając w granicach dostępnego obszaru ekranu.

</details>

<details>
<summary>Português (Brasil)</summary>

- Para chefes compatíveis, mostra a contagem regressiva para o enrage, o tempo estimado para derrotá-lo e a margem restante. Os dados usam os IDs conhecidos do chefe e da dificuldade. Tempos desconhecidos não são estimados.
- A estimativa de vitória usa as mudanças observadas nos PV do chefe. As cores indicam se a derrota estimada ocorrerá antes, perto ou depois do enrage.
- O painel do chefe aparece na prévia dos temas e acompanha o tema ativo.
- O medidor de DPS pode ser ampliado sem ultrapassar a área disponível da tela.

</details>

<details>
<summary>한국어</summary>

- 지원되는 보스의 광폭화 카운트다운, 예상 처치 시간, 남은 시간 여유를 표시합니다. 알려진 보스 및 난이도 ID를 기준으로 데이터를 연결하며, 알 수 없는 타이머는 임의로 추정하지 않습니다.
- 예상 처치 시간은 관측된 보스 HP 변화를 이용합니다. 경고 색상으로 예상 처치가 광폭화 전, 임박 시점, 또는 이후인지 확인할 수 있습니다.
- 보스 패널이 테마 선택 미리보기에 표시되며 현재 테마를 따릅니다.
- DPS 미터를 넓혀도 사용 가능한 화면 영역을 벗어나지 않습니다.

</details>

<details>
<summary>日本語</summary>

- 対応ボスの激怒までのカウントダウン、討伐予想時間、残り時間の余裕を表示します。既知のボスIDと難易度IDで照合し、不明なタイマーは推測しません。
- 討伐予想時間は、観測したボスHPの変化から算出します。色で激怒前、直前、または激怒後の討伐予測を示します。
- ボスパネルはテーマ選択のプレビューに表示され、現在のテーマに合わせて変化します。
- DPSメーターを横に広げても、画面の表示可能な範囲内に収まります。

</details>

## 2.0.3 – Tracker-Designs, Eventmeldungen und OBS-Schutz

- Ziehe Eventmeldungen in der Vorschau an die gewünschte Position oder lass sie im DPS-Meter einfahren. Sie übernehmen das aktive Theme.
- Sechs Designs mit eigener Vorschau. Das Klassenlogo steht rechts, die farbigen Symbole bleiben in den Spielerzeilen. Hintergrundbilder lassen sich mit Strg + V einfügen.
- Die automatische Kampfbereinigung ist von 1 bis 86.400 Sekunden einstellbar. Standard sind 90 Sekunden.
- Beide OBS-Links sind verdeckt und lassen sich für 15 Sekunden einblenden. Die deutsche Sprachauswahl wurde korrigiert und weitere Übersetzungen wurden ergänzt.

<details>
<summary>English</summary>

- Drag alerts into position in the preview or let them slide into the DPS meter using its active theme.
- Preview six designs. The class emblem appears on the right, and player rows keep their colored icons. Paste backgrounds with Ctrl + V.
- Set combat cleanup to 1–86,400 seconds of inactivity. The default is 90 seconds.
- Both OBS links are hidden and can be revealed for 15 seconds. Fixed German language selection and added translations.

</details>

<details>
<summary>Français</summary>

- Déplacez les alertes dans l’aperçu ou affichez-les dans le compteur DPS avec le thème actif.
- Six thèmes à prévisualiser. L’emblème de classe apparaît à droite et les icônes des joueurs restent colorées. Collez un arrière-plan avec Ctrl + V.
- Réglez la réinitialisation après 1 à 86 400 secondes d’inactivité. La valeur par défaut est de 90 secondes.
- Les deux liens OBS sont masqués et peuvent être affichés pendant 15 secondes. La sélection de l’allemand a été corrigée et des traductions ont été ajoutées.

</details>

<details>
<summary>Español</summary>

- Arrastra los avisos en la vista previa o muéstralos en el medidor DPS con el tema activo.
- Previsualiza seis diseños. El emblema de clase aparece a la derecha y los iconos de los jugadores conservan sus colores. Pega fondos con Ctrl + V.
- Ajusta el reinicio automático entre 1 y 86.400 segundos de inactividad. El valor predeterminado es de 90 segundos.
- Ambos enlaces de OBS están ocultos y se pueden mostrar durante 15 segundos. Se corrigió la selección del alemán y se añadieron traducciones.

</details>

<details>
<summary>Italiano</summary>

- Trascina gli avvisi nell’anteprima oppure visualizzali nel misuratore DPS con il tema attivo.
- Sei temi con anteprima. L’emblema della classe appare a destra e le icone dei giocatori restano colorate. Incolla gli sfondi con Ctrl + V.
- Imposta il ripristino automatico dopo 1–86.400 secondi di inattività. Il valore predefinito è 90 secondi.
- Entrambi i link OBS sono nascosti e si possono mostrare per 15 secondi. Corretta la selezione del tedesco e aggiunte nuove traduzioni.

</details>

<details>
<summary>Polski</summary>

- Przeciągnij powiadomienia w podglądzie lub wyświetlaj je w mierniku DPS z aktywnym motywem.
- Sześć motywów z podglądem. Emblemat klasy jest po prawej stronie, a ikony graczy zachowują kolory. Wklej tło za pomocą Ctrl + V.
- Ustaw automatyczne zerowanie po 1–86 400 sekundach bezczynności. Domyślnie jest to 90 sekund.
- Oba linki OBS są ukryte i można je pokazać na 15 sekund. Poprawiono wybór języka niemieckiego i dodano tłumaczenia.

</details>

<details>
<summary>Português (Brasil)</summary>

- Arraste os avisos na prévia ou exiba-os no medidor de DPS com o tema ativo.
- Seis temas com prévia. O emblema da classe fica à direita e os ícones dos jogadores mantêm as cores. Cole imagens de fundo com Ctrl + V.
- Ajuste a limpeza automática para 1 a 86.400 segundos de inatividade. O padrão é 90 segundos.
- Os dois links do OBS ficam ocultos e podem ser exibidos por 15 segundos. A seleção do alemão foi corrigida e novas traduções foram adicionadas.

</details>

<details>
<summary>한국어</summary>

- 미리보기에서 알림을 원하는 위치로 드래그하거나 DPS 미터 안에 현재 테마로 표시할 수 있습니다.
- 테마 6종을 미리 볼 수 있습니다. 직업 문양은 오른쪽에 표시되며 플레이어별 아이콘은 기존 색상을 유지합니다. Ctrl + V로 배경 이미지를 붙여 넣으세요.
- 마지막 전투 활동 후 자동 초기화 시간을 1~86,400초로 설정할 수 있습니다. 기본값은 90초입니다.
- 두 OBS 링크는 기본적으로 숨겨지며 15초간 표시할 수 있습니다. 독일어 선택 오류를 수정하고 번역을 추가했습니다.

</details>

<details>
<summary>日本語</summary>

- プレビューで通知をドラッグして配置するか、DPSメーター内に現在のテーマで表示できます。
- 6種類のテーマをプレビューできます。クラスの紋章は右側に表示され、プレイヤーごとのアイコンは従来の色を維持します。Ctrl + Vで背景画像を貼り付けられます。
- 最後の戦闘操作から自動リセットまでの時間を1～86,400秒に設定できます。初期値は90秒です。
- OBSのリンクは両方とも非表示で、15秒間だけ表示できます。ドイツ語選択時の不具合を修正し、翻訳を追加しました。

</details>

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
