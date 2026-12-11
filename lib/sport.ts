// Sport-Großereignisse (Stand: Dezember 2026, ohne Gewähr). Nur große Turniere, keine Liga-Spieltage.
// Bei Bedarf hier ergänzen: from/to = Zeitraum, highlights = einzelne Termine mit Uhrzeit (deutsche Zeit).
export type SportEvent = { key: string; name: string; from: string; to: string; tv?: string; highlights?: { date: string; time?: string; name: string; tv?: string }[] };

export const SPORT: SportEvent[] = [
  { key: 'darts27', name: 'Darts-WM', from: '2026-12-11', to: '2027-01-03', tv: 'Sport1, DAZN', highlights: [{ date: '2027-01-03', name: 'Darts-WM: Finale', tv: 'Sport1, DAZN' }] },
  { key: '4schanzen27', name: 'Vierschanzentournee', from: '2026-12-28', to: '2027-01-06' },
  {
    key: 'handball27', name: 'Handball-WM in Deutschland', from: '2027-01-13', to: '2027-01-31', tv: 'ProSieben, Joyn', highlights: [
      { date: '2027-01-13', time: '20:30', name: 'Handball-WM: Deutschland – Tunesien (Eröffnung)', tv: 'ProSieben, Joyn' },
      { date: '2027-01-15', time: '20:30', name: 'Handball-WM: Deutschland – Uruguay', tv: 'ProSieben, Joyn' },
      { date: '2027-01-17', time: '20:30', name: 'Handball-WM: Deutschland – Serbien', tv: 'ProSieben, Joyn' },
      { date: '2027-01-29', name: 'Handball-WM: Halbfinals', tv: 'ProSieben, Joyn' },
      { date: '2027-01-31', name: 'Handball-WM: Finale', tv: 'ProSieben, Joyn' },
    ],
  },
  { key: 'biathlon27', name: 'Biathlon-WM in Otepää', from: '2027-02-08', to: '2027-02-21' },
  { key: 'nordisch27', name: 'Nordische Ski-WM in Falun', from: '2027-02-24', to: '2027-03-07' },
];

/** Ereignisse, die zwischen den Tagen a und b (JJJJ-MM-TT) laufen. */
export const sportBetween = (a: string, b: string) => SPORT.filter(e => e.from <= b && e.to >= a);
