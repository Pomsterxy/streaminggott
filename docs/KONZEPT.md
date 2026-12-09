# Streaminggott – Konzept (v1)

> Stand: 09.12.2026 · Status: **Entwurf zur Abnahme**

## 1. Idee in einem Satz

Eine persönliche Web-App fürs iPhone, die jeden Abend zeigt, was es Neues bei deinen
Serien gibt, was im Fernsehen läuft, und die mit Claude eine passende Auswahl empfiehlt.

## 2. Eckdaten (aus der Befragung)

| Thema | Entscheidung |
|---|---|
| Plattform | Web-App (PWA), auf dem iPhone über „Zum Home-Bildschirm“ installierbar |
| Nutzer | Nur du, ein Profil, Zugang per Passwort geschützt |
| Claude | Abendvorschlag per Knopfdruck **und** Chat für Rückfragen; darf auch YouTube-Videos empfehlen |
| API-Schlüssel | Noch keiner vorhanden. Die App läuft auch ohne, die Beratung wird aktiv, sobald der Schlüssel hinterlegt ist |
| Region | Deutschland, deutsche Sprache |
| Deine Dienste | Prime Video, Disney+, Apple TV+, RTL+, Joyn – plus kostenlos: YouTube, ARD/ZDF-Mediathek, arte, 3sat |
| Andere Dienste | Werden angezeigt, deine Dienste aber hervorgehoben und von Claude bevorzugt |
| Lineares TV | Öffentlich-rechtliche Sender und Privatsender (kein Pay-TV) |
| Inhalte | Serien, Filme, Dokus und Reportagen, Shows; Sport nur Großereignisse (Olympia, WM/EM, Finals) |
| Bilder | Poster bzw. Cover und Standbilder der Episoden |
| Listen | Ich schaue gerade, Watchlist, Neue Folgen bzw. neu verfügbar, Demnächst |
| Fortschritt | Manuell in der App abhaken |
| Push | Keine – stattdessen abonnierbarer iPhone-Kalender |
| Startseite | „Heute Abend“ mit drei Bereichen |
| Filter | Verfügbare Zeit, Stimmung, Genre |
| Design | Dunkel, im Stil der Apple TV App |
| Hosting | Cloud im Gratis-Tarif |
| Extras | Spoiler-Schutz, Daumen hoch/runter, Geschmacksprofil, „Kann nicht entscheiden“-Knopf, Abo-Check |
| Nächster Schritt | Klickbarer Entwurf mit Beispieldaten |

## 3. Bildschirme

Unten gibt es eine Tab-Leiste wie in iOS-Apps:
**Heute · Listen · Kalender · Claude · Suche**

### 3.1 Heute (Startseite)
1. **Neue Folgen**: Ein Karussell mit Episoden-Standbild, Serienname, „S2 · F5“, Logo des Dienstes und Laufzeit.
   Es enthält alles, was seit deiner letzten gesehenen Folge neu ist.
2. **Heute im TV**: Highlights ab etwa 20:15 auf deinen Sendern, mit Uhrzeit, Senderlogo, Poster und Genre.
3. **Claudes Tipp**: 3–5 Empfehlungen mit kurzer Begründung („Passt zu deiner Stimmung: spannend, 45 Min.“).
   Darunter können auch YouTube-Videos sein.
   - Die Filterchips oben (Zeit, Stimmung, Genre) wirken auf alle drei Bereiche.
   - Mit dem Knopf „Neu vorschlagen“ und dem Link „Weiter im Chat“ geht es tiefer.

### 3.2 Listen
- **Ich schaue gerade**: Fortschrittsbalken pro Serie. Ein Tippen auf „nächste Folge“ hakt sie ab.
  Wer fertig ist, verschwindet automatisch aus der Liste; bei einer neuen Staffel kommt die Serie automatisch zurück.
- **Watchlist**: Deine Merkliste für Serien, Filme und Dokus.
- **Neue Folgen bzw. neu verfügbar** *(automatisch)*: Was in den letzten 7 Tagen bei deinen Titeln neu ist,
  einschließlich Titeln aus der Watchlist, die neu auf einem deiner Dienste gelandet sind.
- **Demnächst** *(automatisch)*: Angekündigte Folgen, Staffeln und Filmstarts mit Datum.

### 3.3 Kalender
Die Wochenansicht von „Demnächst“: welche Folge an welchem Tag auf welchem Dienst erscheint.

### 3.4 Claude (Chat)
- Ein Chat, in dem Claude deine Listen, deinen Fortschritt, deine Dienste und das heutige TV-Programm kennt.
- Empfohlene Titel erscheinen als antippbare Karten, mit „Zur Watchlist“ in einem Tipp.
- **YouTube:** Claude kann auch YouTube-Videos vorschlagen (z. B. Dokus, Reportagen, Video-Essays,
  passend zu Stimmung und Zeit). Claude sucht dafür selbst über die YouTube-Suche. Es werden nur Videos angezeigt,
  die dort wirklich gefunden wurden, mit Vorschaubild, Kanal und Länge. Erfundene Links gibt es nicht.
  Ein Tippen öffnet das Video in der YouTube-App.

### 3.5 Suche und Detailseite
- Die Suche umfasst Serien, Filme und Dokus.
- Die Detailseite zeigt das Poster, die Beschreibung, **„Hier zu sehen“** (Dienste mit deinen Abos zuerst),
  nächste TV-Ausstrahlungen und die Staffeln mit Episodenliste samt Standbildern und Häkchen.

### 3.6 Einstellungen (Zahnrad oben rechts)
- Deine Dienste inklusive Monatspreis (für den Abo-Check)
- Geschmacksprofil für Claude
- Link zum Kalender-Abo
- Spoiler-Schutz ein oder aus

## 3a. Zusatzfunktionen

**Spoiler-Schutz:** Standbilder und Beschreibungen von Folgen, die du noch nicht gesehen hast, erscheinen
unscharf. Ein Tippen deckt sie auf. Auch Claude verrät nichts über deinen Stand hinaus.

**Daumen hoch / runter:** Auf jeder Detailseite und an jedem Claude-Tipp kannst du einen Daumen vergeben.
Claude lernt daraus deinen Geschmack, und Titel mit Daumen runter werden nicht erneut empfohlen.

**Geschmacksprofil:** Ein freier Text, den du selbst pflegst (z. B. „Mag britische Krimis, keine Sitcoms mit Lachern“).
Er geht bei jeder Anfrage an Claude mit.

**„Kann nicht entscheiden“:** Ein großer Knopf auf der Startseite. Claude wählt genau **einen** Titel für heute
Abend, mit Begründung, „Wo/Wann“ und dem Knopf „Los geht's“, der die App des Dienstes öffnet.

**Abo-Check (monatlich):** Eine Karte auf der Startseite und eine Übersicht in den Einstellungen.
Sie zeigt pro Dienst den Preis, wie viel du dort im letzten Monat geschaut hast (aus deinen Häkchen)
und was demnächst kommt. Daraus folgt ein Hinweis wie: „Disney+ seit 6 Wochen ungenutzt, die nächste
Staffel von X kommt im März. Pausieren spart ca. 30 €.“

**Kalender-Abo:** Eine Kalender-Adresse (iCal), die du einmal auf dem iPhone abonnierst. Darin stehen automatisch:
- neue Folgen und Staffelstarts deiner Serien,
- TV-Termine von Titeln aus deinen Listen,
- Sport-Großereignisse im TV.

**Schnellstart:** Beim ersten Öffnen erscheint ein Raster mit Postern beliebter und aktueller Titel.
Ein Tippen markiert „Schaue ich“, zweimal Tippen „Merken“. So sind deine Listen in wenigen Minuten gefüllt
und Claudes Tipps ab dem ersten Abend brauchbar. Der Schnellstart lässt sich in den Einstellungen erneut öffnen.

**Mediatheken und „Verpasst?“:** ARD, ZDF, arte und 3sat zählen als kostenlose Dienste.
Bei TV-Sendungen, die schon gelaufen sind, zeigt die App an, wenn sie in der Mediathek, auf RTL+ oder bei Joyn abrufbar sind.

## 4. Automatik – was die App selbst erledigt

Das Backend arbeitet täglich (nachts) und bei jedem Öffnen der App:

1. Für jeden Titel in deinen Listen holt es Episodendaten und Verfügbarkeit bei den Diensten.
2. Neue Folgen landen in **Neue Folgen**, angekündigte Termine in **Demnächst**.
3. Wenn eine fertige Serie eine neue Staffel bekommt, wandert sie zurück zu **Ich schaue gerade**.
4. Wenn ein Watchlist-Titel neu auf einem deiner Dienste verfügbar ist, wird er markiert.
5. Es lädt das TV-Programm für heute und morgen für deine Sender und erkennt Titel aus deinen Listen sowie Sport-Großereignisse.
6. Es aktualisiert den Kalender-Feed.
7. Einmal im Monat erstellt es den Abo-Check.

## 5. Datenquellen

| Zweck | Quelle | Anmerkung |
|---|---|---|
| Serien, Filme, Episoden, Termine | **TMDB** (The Movie Database) | Kostenloser API-Schlüssel für private Nutzung, deutsche Texte verfügbar |
| Poster und Standbilder | TMDB | In mehreren Größen |
| „Wo zu sehen“ (DE) | TMDB Watch Providers (Daten von JustWatch) | Enthält Prime, Disney+, Apple TV+, RTL+, Joyn usw. Quellenhinweis ist Pflicht |
| TV-Programm | **Noch zu klären** | Siehe Risiko 1 |
| YouTube-Videos für Claudes Tipps | **YouTube Data API** (Google) | Kostenloser Schlüssel; das Tageskontingent reicht für eine Person locker |
| Beratung | **Claude API** (Anthropic) | Abrechnung nach Verbrauch, sobald der Schlüssel vorhanden ist |

## 6. Technik

- **Frontend:** Next.js (React) als PWA mit Offline-Cache und einem Icon für den Home-Bildschirm
- **Backend:** API-Routen in derselben App. Der Claude- und der TMDB-Schlüssel bleiben auf dem Server
  und gelangen nie in den Browser.
- **Datenbank:** Postgres im Gratis-Tarif (z. B. Neon) für Listen, Fortschritt, Zwischenspeicher und TV-Programm
- **Hosting:** Vercel im Gratis-Tarif mit einem täglichen Cron-Job für die Aktualisierung
- **Schutz:** Ein einfacher Passwort-Login (nur ein Nutzer)
- **Claude-Anbindung:** Die App schickt Claude eine kompakte Zusammenfassung (Listen, Fortschritt,
  neue Folgen, TV heute, Filter) und erhält Empfehlungen als strukturierte Daten, damit sie als Karten erscheinen.
  Für YouTube bekommt Claude ein Werkzeug „YouTube durchsuchen“, das das Backend ausführt.

## 7. Kosten (Schätzung)

| Posten | Kosten |
|---|---|
| Hosting und Datenbank | 0 € (Gratis-Tarife reichen für eine Person) |
| TMDB | 0 € |
| YouTube Data API | 0 € |
| Claude API | Nach Verbrauch, bei einigen Abendvorschlägen und Chats pro Woche voraussichtlich wenige Euro im Monat. Ein Ausgabelimit ist in der Anthropic Console einstellbar |

## 8. Risiken und offene Punkte

1. **TV-Programmdaten:** Für deutsches lineares TV gibt es keine offizielle, frei nutzbare Schnittstelle,
   die alle Sender verlässlich abdeckt. Im Entwurf arbeite ich mit Beispieldaten.
   Vor der echten Version prüfe ich die verfügbaren Quellen und schlage dir die beste vor.
   Notfalls zeigt die App nur die Hauptsender zur Primetime.
2. **Genauigkeit „neue Folge verfügbar“:** TMDB kennt das Ausstrahlungsdatum. Bei manchen Diensten
   erscheinen Folgen in Deutschland später oder zu anderen Uhrzeiten, deshalb kann es kleine Abweichungen geben.
3. **Claude-API-Schlüssel:** Den musst du anlegen (console.anthropic.com). Eine Anleitung folgt, wenn es so weit ist.
4. **YouTube-API-Schlüssel:** Für die YouTube-Empfehlungen brauchst du zusätzlich einen kostenlosen Schlüssel
   aus der Google Cloud Console. Auch dafür gibt es eine Anleitung, wenn es so weit ist.

## 9. Fahrplan

| Stufe | Inhalt |
|---|---|
| **0 – Klickbarer Entwurf** | Alle Bildschirme mit Beispieldaten auf dem iPhone durchklickbar, Feedback einholen |
| 1 – Grundgerüst | Schnellstart, Suche, Detailseite, Listen, Fortschritt, „Wo zu sehen“, echte TMDB-Daten |
| 2 – Automatik | Tägliche Aktualisierung, Neue Folgen, Demnächst, Kalender inklusive iCal-Abo, Startseite „Heute“, Spoiler-Schutz |
| 3 – Claude | Abendvorschlag, Chat, „Kann nicht entscheiden“, Geschmacksprofil, Daumen, YouTube-Empfehlungen |
| 4 – TV-Programm | Anbindung der gewählten Quelle, TV-Bereich auf „Heute“, „Verpasst?“, Sport-Großereignisse |
| 5 – Abo-Check | Preise, Nutzungsauswertung, monatliche Hinweise |

## 10. Bewusst nicht in Version 1

- Push-Benachrichtigungen
- Mehrere Nutzer oder Profile
- Eigene Liste „Gesehen/Abgebrochen“ (Bewertungen gibt es über die Daumen)
- „Was bisher geschah“-Zusammenfassungen
- Import aus Trakt oder TV Time
- Trailer und große Hintergrundbilder
- YouTube-Kanäle abonnieren bzw. verfolgen
