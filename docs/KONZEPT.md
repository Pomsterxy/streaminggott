# Streaminggott – Konzept (v2)

> Stand: 09.12.2026 · Status: **Entwurf zur Abnahme**
> Änderung zu v1: Keine Anbindung an Claude. Die App berechnet Tipps selbst, anhand deiner Interessen und Listen.

## 1. Idee in einem Satz

Eine persönliche Web-App fürs iPhone, die jeden Abend zeigt, was es Neues bei deinen
Serien gibt und was im Fernsehen läuft, und die dir dazu passende Tipps nach deinen Interessen vorschlägt.

## 2. Eckdaten (aus der Befragung)

| Thema | Entscheidung |
|---|---|
| Plattform | Web-App (PWA), auf dem iPhone über „Zum Home-Bildschirm“ installierbar |
| Nutzer | Nur du, ein Profil, Zugang per Passwort geschützt |
| **Schwerpunkt** | **Serien und Dokus**: Übersicht, was du schaust und schauen willst, und Tipps nach deinem Sehverhalten (Umbau 30.12.2026). Trash-TV und Reality bleiben als Bereich „Reality“ und lassen sich mit dem Trash-TV-Fokus wieder nach vorne holen |
| Tipps | Werden von der App selbst berechnet, ohne KI-Dienst. Grundlage sind dein **Interessen-Profil** und **deine Listen** (ähnliche Titel) |
| Region | Deutschland, deutsche Sprache |
| Deine Dienste | Prime Video, Disney+, Apple TV+, RTL+, Joyn – plus kostenlos: YouTube, ARD/ZDF-Mediathek, arte, 3sat |
| Andere Dienste | Werden angezeigt, deine Dienste aber hervorgehoben und in den Tipps bevorzugt |
| Lineares TV | Öffentlich-rechtliche Sender und Privatsender (kein Pay-TV) |
| Inhalte | Serien, Filme, Dokus und Reportagen, Shows; Sport nur Großereignisse (Olympia, WM/EM, Finals) |
| YouTube | Die App sucht automatisch Videos zu deinen Interessen-Themen |
| Bilder | Poster bzw. Cover und Standbilder der Episoden |
| Listen | Ich schaue gerade, Watchlist, Neue Folgen bzw. neu verfügbar, Demnächst |
| Fortschritt | Manuell in der App abhaken |
| Push | Keine – stattdessen abonnierbarer iPhone-Kalender |
| Startseite | „Heute Abend“ mit drei Bereichen |
| Filter | Verfügbare Zeit, Stimmung, Genre |
| Design | Dunkel, im Stil der Apple TV App |
| Hosting | Cloud im Gratis-Tarif |
| Extras | Schnellstart, Spoiler-Schutz, „Kann nicht entscheiden“-Knopf, Abo-Check, Kalender-Abo, Mediatheken |

## 3. Bildschirme

Unten gibt es eine Tab-Leiste wie in iOS-Apps:
**Heute · Listen · Kalender · Für dich · Suche**

### 3.1 Heute (Startseite)
1. **Neue Folgen**: Ein Karussell mit Szenenbild, Serienname, „S2 · F5“, Dienst und Laufzeit.
2. **Heute im TV**: Highlights ab etwa 20:15 auf deinen Sendern. Titel aus deinen Listen und Treffer zu deinen Interessen sind markiert.
3. **Tipps für heute**: 3–4 Vorschläge mit kurzer Begründung (z. B. „Weil du *Hafenlichter* schaust“ oder „Passt zu deinem Thema Weltraum“).
   Darunter können auch YouTube-Videos sein.
   - Die Filterchips oben (Zeit, Stimmung, Genre) wirken auf alle drei Bereiche.
   - Mit „Neu vorschlagen“ kommen andere Vorschläge.

### 3.2 Listen
- **Ich schaue gerade**: Fortschrittsbalken pro Serie. Ein Tippen auf „nächste Folge“ hakt sie ab.
  Wer fertig ist, verschwindet automatisch aus der Liste; bei einer neuen Staffel kommt die Serie automatisch zurück.
- **Watchlist**: Deine Merkliste für Serien, Filme und Dokus.
- **Neue Folgen bzw. neu verfügbar** *(automatisch)*: Was in den letzten 7 Tagen bei deinen Titeln neu ist,
  einschließlich Titeln aus der Watchlist, die neu auf einem deiner Dienste gelandet sind.
- **Demnächst** *(automatisch)*: Angekündigte Folgen, Staffeln und Filmstarts mit Datum.

### 3.3 Kalender
Die Wochenansicht von „Demnächst“: welche Folge an welchem Tag auf welchem Dienst erscheint.

### 3.4 Für dich
- **Dein Interessen-Profil** oben, jederzeit änderbar:
  - Lieblingsgenres (Reality, Krimi, Doku, Sci-Fi, …)
  - Stimmungen, die du magst (z. B. trashig, lustig, spannend)
  - Themen, mit eigenen Trash-TV-Bereichen: Dating-Shows, Promi-Shows, Doku-Soaps, Auswanderer –
    dazu weitere wie Weltraum, Geschichte, Natur, True Crime
  - No-Gos (z. B. Kochshows, Horror, Überlänge), die nie vorgeschlagen werden
- **„Weil du … schaust“**: Pro Serie oder Film aus deinen Listen eine Reihe ähnlicher Titel.
- **Neu zu deinen Themen**: Neue Titel bei deinen Diensten, die zu Profil und Themen passen.
- **YouTube zu deinen Themen**: Passende Videos, gesucht nach deinen Themen und sortiert nach Länge.

### 3.5 Suche und Detailseite
- Die Suche umfasst Serien, Filme und Dokus.
- Die Detailseite zeigt das Poster, die Beschreibung, **„Hier zu sehen“** (Dienste mit deinen Abos zuerst),
  nächste TV-Ausstrahlungen, die Staffeln mit Episodenliste samt Standbildern und Häkchen
  sowie **„Ähnliche Titel“**.

### 3.6 Einstellungen (Zahnrad oben rechts)
- Deine Dienste inklusive Monatspreis (für den Abo-Check)
- Link zum Kalender-Abo
- Spoiler-Schutz ein oder aus
- Schnellstart erneut öffnen

## 3a. So entstehen die Tipps

Für jeden Kandidaten (neue Folgen, Watchlist, TV heute, neue Titel bei deinen Diensten, ähnliche Titel, YouTube)
vergibt die App Punkte:

| Kriterium | Wirkung |
|---|---|
| Genre aus deinem Profil | + |
| Stimmung aus deinem Profil bzw. aus dem Filter | + |
| Thema aus deinem Profil (aus den TMDB-Schlagwörtern) | + |
| Ähnlich zu einem Titel aus deinen Listen (TMDB „Empfehlungen/Ähnliche“) | + |
| Bei deinen Diensten oder kostenlos verfügbar | + |
| Neue Folge einer Serie, die du schaust | ++ |
| Passt zur verfügbaren Zeit | + |
| No-Go aus deinem Profil | wird ausgeschlossen |

Die besten Treffer erscheinen mit der Begründung, die am meisten Punkte gebracht hat.
Das ist nachvollziehbar, läuft ohne KI-Dienst und kostet nichts.

## 3a+. Trash-TV im Fokus

- **Tägliche Formate:** Viele Reality-Shows erscheinen täglich oder mehrmals pro Woche. „Neue Folgen“ fasst sie zusammen
  („3 neue Folgen warten“), damit die Startseite nicht überläuft.
- **Live-Shows im TV:** Live-Formate am Abend (z. B. 22:15 auf SAT.1) erscheinen unter „Heute im TV“ und im Kalender.
  Ist eine Sendung vorbei, zeigt „Verpasst?“, wo sie danach abrufbar ist (oft vorab oder danach bei RTL+ oder Joyn).
- **Staffelstarts als Ereignis:** Neue Staffeln großer Reality-Formate stehen in „Demnächst“ und im Kalender-Abo,
  genau wie Sport-Großereignisse.
- **YouTube:** Zu den Trash-TV-Themen werden auch passende YouTube-Videos gefunden (Rückblicke, Best-of, Reaktionen).

**Deine aktuellen Formate (Stand Dezember 2026, recherchiert):**

| Format | Wo | Rhythmus |
|---|---|---|
| Das große Promi-Büßen (Staffel 5) | Joyn, Free-TV auf SAT.1 | Neue Folgen montags auf Joyn, dienstags 22:10 auf SAT.1 |
| Temptation Island VIP (Staffel 7) | RTL+ | Neue Folgen montags |
| Prominent verwandt (Ableger von „Prominent getrennt“) | RTL+ | Termine noch zu prüfen |
| Forsthaus Rampensau Germany (neue Staffel) | Joyn+ vorab; ab 1.1.2027 kostenlos bei Joyn und auf sixx | wöchentlich |

Die Quellen widersprechen sich teilweise bei den genauen Terminen. Die fertige App holt sie automatisch über TMDB und das TV-Programm.
Für „Forsthaus Rampensau“ vorab braucht es **Joyn+** (das kostenpflichtige Joyn-Abo).

## 3b. Zusatzfunktionen

**Spoiler-Schutz:** Standbilder und Beschreibungen von Folgen, die du noch nicht gesehen hast, erscheinen unscharf.
Ein Tippen deckt sie auf.

**„Kann nicht entscheiden“:** Ein großer Knopf auf der Startseite. Die App wählt den Tipp mit den meisten Punkten
als **einen** Titel für heute Abend, mit Begründung, „Wo/Wann“ und dem Knopf „Los geht's“, der die App des Dienstes öffnet.

**Abo-Check (monatlich):** Eine Karte auf der Startseite und eine Übersicht in den Einstellungen.
Sie zeigt pro Dienst den Preis, wie viel du dort im letzten Monat geschaut hast (aus deinen Häkchen)
und was demnächst kommt. Daraus folgt ein Hinweis wie: „Disney+ seit 6 Wochen ungenutzt, die nächste
Staffel von X kommt im März. Pausieren spart ca. 30 €.“

**Kalender-Abo:** Eine Kalender-Adresse (iCal), die du einmal auf dem iPhone abonnierst. Darin stehen automatisch:
- neue Folgen und Staffelstarts deiner Serien,
- TV-Termine von Titeln aus deinen Listen,
- Sport-Großereignisse im TV.

**Schnellstart:** Beim ersten Öffnen erscheint zuerst die Auswahl deiner Interessen (Genres, Themen, No-Gos),
danach ein Raster mit Postern beliebter Titel. Ein Tippen markiert „Schaue ich“, zweimal Tippen „Merken“.
So sind Profil und Listen in wenigen Minuten gefüllt, und die Tipps sind ab dem ersten Abend brauchbar.

**Mediatheken und „Verpasst?“:** ARD, ZDF, arte und 3sat zählen als kostenlose Dienste.
Bei TV-Sendungen, die schon gelaufen sind, zeigt die App an, wenn sie in der Mediathek, auf RTL+ oder bei Joyn abrufbar sind.

## 4. Automatik – was die App selbst erledigt

Das Backend arbeitet täglich (nachts) und bei jedem Öffnen der App:

1. Für jeden Titel in deinen Listen holt es Episodendaten, Verfügbarkeit und ähnliche Titel.
2. Neue Folgen landen in **Neue Folgen**, angekündigte Termine in **Demnächst**.
3. Wenn eine fertige Serie eine neue Staffel bekommt, wandert sie zurück zu **Ich schaue gerade**.
4. Wenn ein Watchlist-Titel neu auf einem deiner Dienste verfügbar ist, wird er markiert.
5. Es holt neue Titel bei deinen Diensten und YouTube-Videos zu deinen Themen und berechnet die Tipps neu.
6. Es lädt das TV-Programm für heute und morgen für deine Sender und erkennt Titel aus deinen Listen,
   Treffer zu deinen Interessen sowie Sport-Großereignisse.
7. Es aktualisiert den Kalender-Feed.
8. Einmal im Monat erstellt es den Abo-Check.

## 5. Datenquellen

| Zweck | Quelle | Anmerkung |
|---|---|---|
| Serien, Filme, Episoden, Termine | **TMDB** (The Movie Database) | Kostenloser API-Schlüssel für private Nutzung, deutsche Texte verfügbar |
| Poster und Standbilder | TMDB | In mehreren Größen |
| Ähnliche Titel, Genres, Schlagwörter | TMDB | Grundlage für die Tipps |
| „Wo zu sehen“ (DE) | TMDB Watch Providers (Daten von JustWatch) | Enthält Prime, Disney+, Apple TV+, RTL+, Joyn usw. Quellenhinweis ist Pflicht |
| TV-Programm | **Noch zu klären** | Siehe Risiko 1 |
| YouTube-Videos zu deinen Themen | **YouTube Data API** (Google) | Kostenloser Schlüssel; das Tageskontingent reicht für eine Person locker |

## 6. Technik

- **Frontend:** Next.js (React) als PWA mit Offline-Cache und einem Icon für den Home-Bildschirm
- **Backend:** API-Routen in derselben App. Die TMDB- und YouTube-Schlüssel bleiben auf dem Server
  und gelangen nie in den Browser.
- **Datenbank:** Postgres im Gratis-Tarif (z. B. Neon) für Listen, Fortschritt, Interessen, Zwischenspeicher und TV-Programm
- **Hosting:** Vercel im Gratis-Tarif mit einem täglichen Cron-Job für die Aktualisierung
- **Schutz:** Ein einfacher Passwort-Login (nur ein Nutzer)
- **Tipps:** Ein eigenes Punktesystem (siehe 3a) direkt im Backend, ohne externe KI

## 7. Kosten (Schätzung)

| Posten | Kosten |
|---|---|
| Hosting und Datenbank | 0 € (Gratis-Tarife reichen für eine Person) |
| TMDB | 0 € |
| YouTube Data API | 0 € |
| **Gesamt** | **0 € im Monat** |

## 8. Risiken und offene Punkte

1. **TV-Programmdaten:** Für deutsches lineares TV gibt es keine offizielle, frei nutzbare Schnittstelle,
   die alle Sender verlässlich abdeckt. Im Entwurf arbeite ich mit Beispieldaten.
   Vor der echten Version prüfe ich die verfügbaren Quellen und schlage dir die beste vor.
   Notfalls zeigt die App nur die Hauptsender zur Primetime.
2. **Genauigkeit „neue Folge verfügbar“:** TMDB kennt das Ausstrahlungsdatum. Bei manchen Diensten
   erscheinen Folgen in Deutschland später oder zu anderen Uhrzeiten, deshalb kann es kleine Abweichungen geben.
3. **Reality-Formate in den Datenquellen:** Deutsche Reality-Shows sind bei TMDB oft weniger vollständig gepflegt
   (fehlende Episodentitel oder Bilder). Das TV-Programm ist für Trash-TV daher besonders wichtig.
   Fehlende Bilder ersetzt die App durch das Senderlogo bzw. das Poster.
4. **Qualität der Tipps:** Ohne KI sind die Tipps regelbasiert. Sie sind gut nachvollziehbar, aber weniger „verständnisvoll“
   als eine Beratung. Je gepflegter Profil und Listen sind, desto besser werden sie.
5. **API-Schlüssel:** Für TMDB und YouTube brauchst du je einen kostenlosen Schlüssel. Eine Anleitung folgt, wenn es so weit ist.

## 9. Fahrplan

| Stufe | Inhalt |
|---|---|
| **0 – Klickbarer Entwurf** ✅ | Alle Bildschirme mit Beispieldaten auf dem iPhone durchklickbar, Feedback einholen |
| **1 – Grundgerüst** ✅ | Passwortschutz, Schnellstart, Suche, Detailseite, Listen, Fortschritt, „Wo zu sehen“, echte TMDB-Daten; vorgezogen aus Stufe 2: Neue Folgen, Demnächst, Spoiler-Schutz |
| **2 – Automatik** ✅ | Kalender-Tab (30 Tage, jede angekündigte Folge), iCal-Abo fürs iPhone (geheimer Link, 120 Tage, aktualisiert sich selbst), fertige Serien kehren bei neuen Folgen nach „Schaue ich“ zurück, Watchlist-Titel bekommen „Neu verfügbar“, sobald sie bei einem deiner Dienste laufen. Die Automatik läuft bei jedem Öffnen, ein Zeitplan ist nicht nötig. |
| **3 – Tipps** ✅ | Punktesystem aus Interessen (Genres, Stimmungen, Themen als TMDB-Schlagwörter, No-Gos als Ausschluss) und deinen Listen (Empfehlungen zu dem, was du schaust), Bonus für deine Dienste; „Für dich“ auf Heute und als eigene Seite mit Begründung, „+ Watchlist“ und „Nicht für mich“; „Kann nicht entscheiden“ mit Zeit, Stimmung und Genre; YouTube-Videos zu deinen Reality-Shows und Themen (optional, YOUTUBE_API_KEY) |
| **4 – TV-Programm** ✅ | Quelle TVmaze (frei, ohne Schlüssel, CC BY-SA; vor allem Serien und Shows, Filme fehlen teils). „Heute im TV“ auf Heute, Seite `/tv` mit 7 Tagen, „Für dich“/„Alles“ und öffentlich/privat; „Verpasst?“ (7 Tage) mit Link zur Mediathek bzw. zu RTL+/Joyn; TV-Ausstrahlungen deiner Serien im Kalender und Abo; Sport-Großereignisse als gepflegte Liste in `lib/sport.ts` |
| **5 – Abo-Check** ✅ | Seite `/abo`: Kosten pro Monat und Jahr, pro Abo die einzeln abgehakten Folgen der letzten 30 Tage, Preis pro Folge, laufende Serien und nächste Termine; Einstufung „Lohnt sich“, „Wenig genutzt“ oder „Kaum genutzt“ mit Spartipp und Termin zum Wiederabonnieren; nicht abonnierte Dienste mit Titeln, die es nur dort gibt. Hinweis auf Heute in der ersten Woche jedes Monats oder bei kaum genutzten Abos. |

## 9a. Trash-TV-Fokus (Dezember 2026)

Schalter im Profil, standardmäßig an. Dann gilt:
- **Tipps:** Deutsche Reality-Formate (Genre Reality, aus Deutschland oder auf Deutsch) bekommen deutlich mehr Punkte, fremdsprachige Titel außerhalb von Reality weniger. Zusätzlich werden bekannte deutsche Trash-Formate gezielt gesucht (Liste `TRASH_SEEDS` in `lib/interests.ts`). Auf Heute gibt es eine eigene Reihe „Trash-TV für dich“, unter „Für dich“ einen Filter „Trash-TV“.
- **TV-Programm:** Reality bei den Privatsendern und bekannte Formate stehen oben.
- **YouTube:** Zwei feste Suchen nach deutschem Trash-TV vor den Themen.

## 9b. Tab „Entdecken“ (Dezember 2026)

Der Tab „Entdecken“ ersetzt „Suche“ in der Leiste unten. Die Suche ist oben im Tab als Suchfeld erreichbar.

- **Trash-TV läuft gerade:** deutsche Reality-Formate mit laufender Staffel. Quelle ist TMDB: Genre Reality aus Deutschland mit Sendeterminen zwischen 21 Tagen zurück und 14 Tagen voraus, dazu die bekannten Trash-Formate. Jede Show zeigt Sender, Dienst und die nächste Folge. „Läuft“ steht vor „Startet“ und „Neue Folge“. Die Liste wird 3 Stunden zwischengespeichert.
- **NDR-Dokus:** Dokus und Reportagen des NDR ab 20 Minuten, die neuesten oben, nach Tagen gruppiert. Ein Tipp öffnet die Sendung in der ARD Mediathek. Quelle ist die öffentliche Suche von MediathekViewWeb. Die API ist nicht offiziell dokumentiert, Fehler werden deshalb abgefangen. Nachrichten, Magazine, Talkshows und Doppelfassungen (Audiodeskription, Gebärdensprache) werden herausgefiltert. Die Liste wird 30 Minuten zwischengespeichert.

- **YouTube:** dritter Reiter in „Entdecken“. „Deine Kanäle“ zeigt die neuesten Videos der Kanäle, die du in der App einträgst (Name, @Handle oder Link). Die Videos kommen aus den öffentlichen RSS-Feeds von YouTube, ohne Anmeldung und ohne Kontingent; Shorts fallen weg, jeder Feed wird 30 Minuten zwischengespeichert. Ein Tipp auf einen Kanal filtert die Liste. „Vorschläge“ zeigt die bisherigen YouTube-Tipps (braucht `YOUTUBE_API_KEY`). Mit Schlüssel klappt die Kanalsuche auch über den Namen, ohne Schlüssel am besten über @Handle oder Link.

## 10. Bewusst nicht in Version 1

- KI-Beratung bzw. Chat
- Daumen hoch/runter (kann später als zusätzliches Signal für die Tipps dazukommen)
- Push-Benachrichtigungen
- Mehrere Nutzer oder Profile
- Eigene Liste „Gesehen/Abgebrochen“
- „Was bisher geschah“-Zusammenfassungen
- Import aus Trakt oder TV Time
- Trailer und große Hintergrundbilder
- YouTube-Kanäle abonnieren bzw. verfolgen
