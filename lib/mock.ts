// Nur für lokale Tests ohne TMDB-Zugang (TMDB_MOCK=1). Wird in Produktion nie verwendet.
const d = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const prov = (names: string[]) => ({ results: { DE: { link: 'https://www.themoviedb.org/', flatrate: names.map((n, i) => ({ provider_id: 100 + i, provider_name: n, logo_path: null })) } } });

const SHOWS: any[] = [
  { id: 1, name: 'Testshow Büßer-Camp', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 8, -900], [2, 8, -500], [3, 10, -140]], lastS: 3, lastE: 6, nextIn: 5, prov: ['Joyn'], overview: 'Prominente büßen im Camp.' },
  { id: 2, name: 'Testshow Versuchung', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 10, -400], [2, 10, -30]], lastS: 2, lastE: 8, nextIn: 2, prov: ['RTL+'], overview: 'Paare auf der Insel.' },
  { id: 3, name: 'Testshow Forsthaus', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 8, -20]], lastS: 1, lastE: 3, nextIn: 4, prov: ['Joyn Plus'], overview: 'Wettkampf im Wald.' },
  { id: 4, name: 'Testkrimi Hafen', genres: [{ id: 80, name: 'Krimi' }], seasons: [[1, 6, -40], [2, 6, 20]], lastS: 1, lastE: 6, nextIn: null, prov: ['ZDF', 'Netflix'], overview: 'Ein Krimi am Hafen.' },
];
const tv = (s: any) => ({
  id: s.id, name: s.name, overview: s.overview, genres: s.genres, first_air_date: d(-1000), poster_path: null, backdrop_path: null,
  episode_run_time: [45], number_of_seasons: s.seasons.length, status: 'Returning Series',
  seasons: s.seasons.map(([n, c, off]: number[]) => ({ season_number: n, episode_count: c, air_date: d(off), name: `Staffel ${n}`, poster_path: null })),
  last_episode_to_air: { season_number: s.lastS, episode_number: s.lastE, air_date: d(-2), name: 'Letzte Folge' },
  next_episode_to_air: s.nextIn == null ? null : { season_number: s.lastS, episode_number: s.lastE + 1, air_date: d(s.nextIn), name: 'Nächste Folge' },
  'watch/providers': prov(s.prov),
  recommendations: { results: SHOWS.filter(x => x.id !== s.id).map(x => ({ id: x.id, name: x.name, media_type: 'tv', poster_path: null })) },
  similar: { results: [] },
});

export function mock(path: string, params: Record<string, any>) {
  let m;
  if (path === '/search/multi') {
    const qq = String(params.query || '').toLowerCase();
    return { results: SHOWS.filter(s => s.name.toLowerCase().includes(qq.split(' ')[0]) || qq.length < 3).map(s => ({ id: s.id, name: s.name, media_type: 'tv', first_air_date: d(-1000), poster_path: null, overview: s.overview })) };
  }
  if (path.startsWith('/trending') || path.startsWith('/discover')) return { results: SHOWS.map(s => ({ id: s.id, name: s.name, media_type: 'tv', poster_path: null, genre_ids: [10764] })) };
  if ((m = path.match(/^\/tv\/(\d+)\/season\/(\d+)$/))) {
    const s = SHOWS.find(x => x.id === +m[1]); const se = s.seasons.find((x: number[]) => x[0] === +m[2]);
    // Laufende Staffel: bis lastE ausgestrahlt (letzte vor 2 Tagen), danach ab nextIn wöchentlich.
    const at = (i: number) => s.lastS !== se[0] ? se[2] + i * 7 : i < s.lastE ? -2 - (s.lastE - 1 - i) * 7 : (s.nextIn ?? 7) + (i - s.lastE) * 7;
    return { season_number: se[0], episodes: Array.from({ length: se[1] }, (_, i) => ({ episode_number: i + 1, name: i === 0 ? 'Der Anfang' : `Folge ${i + 1}`, overview: 'Beschreibung der Folge.', air_date: d(at(i)), still_path: null, runtime: 45 })) };
  }
  if ((m = path.match(/^\/tv\/(\d+)$/))) return tv(SHOWS.find(x => x.id === +m[1]));
  if ((m = path.match(/^\/movie\/(\d+)$/))) return { id: +m[1], title: 'Testfilm', overview: 'Ein Film.', genres: [], release_date: d(-100), runtime: 100, 'watch/providers': prov(['Disney Plus']), recommendations: { results: [] }, similar: { results: [] } };
  return { results: [] };
}
