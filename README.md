# Streaminggott

Persönliche Web-App (PWA) fürs iPhone: neue Folgen, Listen und Tipps für den Fernsehabend.

- Konzept: [`docs/KONZEPT.md`](docs/KONZEPT.md)
- Klickbarer Entwurf mit Beispieldaten: [`public/entwurf/`](public/entwurf/) (in der App unter `/entwurf/`)

## Technik

Next.js (App Router) auf Vercel, Postgres (Neon), Daten von TMDB, TV-Programm von TVmaze (ohne Schlüssel), NDR-Dokus über die öffentliche Suche von MediathekViewWeb (ohne Schlüssel). Sport-Großereignisse stehen in `lib/sport.ts`.

| Variable | Zweck |
|---|---|
| `TMDB_TOKEN` | TMDB-API-Lesezugriffstoken (oder klassischer API-Schlüssel) |
| `DATABASE_URL` | Postgres-Verbindung (setzt die Neon-Integration in Vercel automatisch) |
| `APP_PASSWORD` | Passwort für den Zugang zur App |
| `YOUTUBE_API_KEY` | optional: YouTube-Tipps unter „Für dich“ |

### YouTube-Schlüssel anlegen (kostenlos)

1. In der Google Cloud Console (console.cloud.google.com) ein Projekt anlegen.
2. Unter „APIs & Dienste › Bibliothek“ die **YouTube Data API v3** aktivieren.
3. Unter „APIs & Dienste › Anmeldedaten“ einen **API-Schlüssel** erstellen und ihn auf die YouTube Data API v3 beschränken.
4. In Vercel unter Project › Settings › Environment Variables `YOUTUBE_API_KEY` anlegen und neu deployen.

Die App nutzt höchstens 6 Suchen alle 6 Stunden, das freie Tageskontingent reicht dafür.

Lokal testen ohne TMDB-Zugang: `TMDB_MOCK=1 DATABASE_URL=… APP_PASSWORD=… npm run build && npm start`.

Film- und Seriendaten: TMDB. Diese App nutzt die TMDB-API, ist aber nicht von TMDB unterstützt oder zertifiziert. Verfügbarkeit: JustWatch.
