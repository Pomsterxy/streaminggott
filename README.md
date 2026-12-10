# Streaminggott

Persönliche Web-App (PWA) fürs iPhone: neue Folgen, Listen und Tipps für den Fernsehabend.

- Konzept: [`docs/KONZEPT.md`](docs/KONZEPT.md)
- Klickbarer Entwurf mit Beispieldaten: [`public/entwurf/`](public/entwurf/) (in der App unter `/entwurf/`)

## Technik

Next.js (App Router) auf Vercel, Postgres (Neon), Daten von TMDB.

| Variable | Zweck |
|---|---|
| `TMDB_TOKEN` | TMDB-API-Lesezugriffstoken (oder klassischer API-Schlüssel) |
| `DATABASE_URL` | Postgres-Verbindung (setzt die Neon-Integration in Vercel automatisch) |
| `APP_PASSWORD` | Passwort für den Zugang zur App |

Lokal testen ohne TMDB-Zugang: `TMDB_MOCK=1 DATABASE_URL=… APP_PASSWORD=… npm run build && npm start`.

Film- und Seriendaten: TMDB. Diese App nutzt die TMDB-API, ist aber nicht von TMDB unterstützt oder zertifiziert. Verfügbarkeit: JustWatch.
