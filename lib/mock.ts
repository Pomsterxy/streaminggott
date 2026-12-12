// Nur für lokale Tests ohne TMDB-Zugang (TMDB_MOCK=1). Wird in Produktion nie verwendet.
const d = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const prov = (names: string[]) => ({ results: { DE: { link: 'https://www.themoviedb.org/', flatrate: names.map((n, i) => ({ provider_id: 100 + i, provider_name: n, logo_path: null })) } } });

const SHOWS: any[] = [
  { id: 1, name: 'Testshow Büßer-Camp', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 8, -900], [2, 8, -500], [3, 10, -140]], lastS: 3, lastE: 6, nextIn: 5, prov: ['Joyn'], overview: 'Prominente büßen im Camp.' },
  { id: 2, name: 'Testshow Versuchung', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 10, -400], [2, 10, -30]], lastS: 2, lastE: 8, nextIn: 2, prov: ['RTL+'], overview: 'Paare auf der Insel.' },
  { id: 3, name: 'Testshow Forsthaus', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 8, -20]], lastS: 1, lastE: 3, nextIn: 4, prov: ['Joyn Plus'], overview: 'Wettkampf im Wald.' },
  { id: 4, name: 'Testkrimi Hafen', genres: [{ id: 80, name: 'Krimi' }], seasons: [[1, 6, -40], [2, 6, 20]], lastS: 1, lastE: 6, nextIn: null, prov: ['ZDF', 'Netflix'], overview: 'Ein Krimi am Hafen.' },
];
// Kandidaten für Tipps (tauchen nicht in der Suche auf).
const TIPS: any[] = [
  { id: 11, name: 'Testshow Liebesvilla', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 10, -60]], lastS: 1, lastE: 10, nextIn: null, prov: ['RTL+'], overview: 'Singles in einer Villa.' },
  { id: 12, name: 'Testshow Promi-Dschungel', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 12, -30]], lastS: 1, lastE: 9, nextIn: 1, prov: ['Joyn'], overview: 'Promis im Camp.' },
  { id: 13, name: 'Testdoku Weltall', genres: [{ id: 99, name: 'Dokumentarfilm' }], seasons: [[1, 6, -300]], lastS: 1, lastE: 6, nextIn: null, prov: ['ZDF'], overview: 'Reise durchs All.' },
  { id: 14, name: 'Testkomödie Büro', genres: [{ id: 35, name: 'Komödie' }], seasons: [[1, 8, -500]], lastS: 1, lastE: 8, nextIn: null, prov: ['Netflix'], overview: 'Chaos im Büro.' },
  { id: 16, name: 'Testshow Sommerhaus', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 10, -200]], lastS: 1, lastE: 10, nextIn: null, prov: ['RTL+'], overview: 'Promi-Paare im Sommerhaus.' },
  { id: 17, name: 'Testshow Neustart', genres: [{ id: 10764, name: 'Reality' }], seasons: [[1, 10, -300], [2, 10, 45]], lastS: 1, lastE: 10, nextIn: null, prov: ['RTL+'], overview: 'Neue Staffel kommt.' },
  { id: 15, name: 'Testhorror Keller', genres: [{ id: 27, name: 'Horror' }, { id: 9648, name: 'Mystery' }], seasons: [[1, 8, -50]], lastS: 1, lastE: 8, nextIn: null, prov: ['Prime Video'], overview: 'Gruselig.' },
];
const ALL = () => [...SHOWS, ...TIPS];
const short = (x: any, type = 'tv') => ({ id: x.id, name: x.name, media_type: type, poster_path: null, backdrop_path: null, genre_ids: x.genres.map((g: any) => g.id), popularity: 50 - x.id, vote_average: 7, vote_count: 80, first_air_date: d(x.seasons[0][2]), origin_country: x.genres.some((g: any) => g.id === 10764) ? ['DE'] : ['US'], original_language: x.genres.some((g: any) => g.id === 10764) ? 'de' : 'en', overview: x.overview });
const tv = (s: any) => ({
  id: s.id, name: s.name, overview: s.overview, genres: s.genres, networks: [{ name: s.prov[0] }],
  origin_country: s.genres.some((g: any) => g.id === 10764) ? ['DE'] : ['US'], original_language: s.genres.some((g: any) => g.id === 10764) ? 'de' : 'en', first_air_date: d(-1000), poster_path: null, backdrop_path: null,
  episode_run_time: [45], number_of_seasons: s.seasons.length, status: 'Returning Series',
  seasons: s.seasons.map(([n, c, off]: number[]) => ({ season_number: n, episode_count: c, air_date: d(off), name: `Staffel ${n}`, poster_path: null })),
  last_episode_to_air: { season_number: s.lastS, episode_number: s.lastE, air_date: d(-2), name: 'Letzte Folge' },
  next_episode_to_air: s.nextIn == null ? null : { season_number: s.lastS, episode_number: s.lastE + 1, air_date: d(s.nextIn), name: 'Nächste Folge' },
  networks: [{ name: s.id === 4 ? 'ZDF' : s.prov[0] === 'Joyn' ? 'SAT.1' : 'RTL' }],
  origin_country: s.genres.some((g: any) => g.id === 10764) ? ['DE'] : ['US'], original_language: s.genres.some((g: any) => g.id === 10764) ? 'de' : 'en',
  'watch/providers': prov(s.prov),
  recommendations: { results: [...SHOWS, TIPS[0], TIPS[1]].filter(x => x.id !== s.id).map(x => short(x)) },
  similar: { results: [] },
});

export function mock(path: string, params: Record<string, any>) {
  let m;
  if (path === '/search/multi') {
    const qq = String(params.query || '').toLowerCase();
    return { results: SHOWS.filter(s => s.name.toLowerCase().includes(qq.split(' ')[0]) || qq.length < 3).map(s => ({ id: s.id, name: s.name, media_type: 'tv', first_air_date: d(-1000), poster_path: null, overview: s.overview })) };
  }
  if (path === '/search/tv') return { results: String(params.query).startsWith('Das Sommerhaus') ? [{ ...short(TIPS.find(x => x.id === 16)), genre_ids: [] }] : [] };
  if (path === '/search/keyword') return { results: [{ id: 500 + String(params.query).length, name: params.query }] };
  if (path === '/discover/movie') return { results: [{ id: 21, title: 'Testfilm Weltall', genre_ids: [878, 99], popularity: 30, vote_average: 7.5, vote_count: 100, release_date: d(-40), overview: 'Ein Film im All.' }, { id: 22, title: 'Testfilm Überlang', genre_ids: [80], popularity: 30, vote_average: 7, vote_count: 100, release_date: d(-400) }] };
  if (path.startsWith('/discover')) return { results: params.with_keywords ? [short(TIPS[2]), short(TIPS[1])] : ALL().filter(x => x.id !== 16).map(x => short(x)) };
  if (path.startsWith('/trending')) return { results: SHOWS.map(s => ({ id: s.id, name: s.name, media_type: 'tv', poster_path: null, genre_ids: [10764] })) };
  if ((m = path.match(/^\/tv\/(\d+)\/season\/(\d+)$/))) {
    const s = ALL().find(x => x.id === +m[1]); const se = s.seasons.find((x: number[]) => x[0] === +m[2]);
    // Laufende Staffel: bis lastE ausgestrahlt (letzte vor 2 Tagen), danach ab nextIn wöchentlich.
    const at = (i: number) => s.lastS !== se[0] ? se[2] + i * 7 : i < s.lastE ? -2 - (s.lastE - 1 - i) * 7 : (s.nextIn ?? 7) + (i - s.lastE) * 7;
    return { season_number: se[0], episodes: Array.from({ length: se[1] }, (_, i) => ({ episode_number: i + 1, name: i === 0 ? 'Der Anfang' : `Folge ${i + 1}`, overview: 'Beschreibung der Folge.', air_date: d(at(i)), still_path: null, runtime: 45 })) };
  }
  if ((m = path.match(/^\/tv\/(\d+)$/))) return tv(ALL().find(x => x.id === +m[1]));
  if ((m = path.match(/^\/movie\/(\d+)$/))) return { id: +m[1], title: +m[1] === 22 ? 'Testfilm Überlang' : +m[1] === 21 ? 'Testfilm Weltall' : 'Testfilm', overview: 'Ein Film.', genres: +m[1] === 21 ? [{ id: 878, name: 'Science Fiction' }] : [], release_date: d(-100), runtime: +m[1] === 22 ? 150 : 100, 'watch/providers': prov(['Disney Plus']), recommendations: { results: [] }, similar: { results: [] } };
  return { results: [] };
}

// TV-Programm für Tests: zwei deiner Serien, Reality, Krimi, Kochshow, Nachrichten.
export function mockSchedule(date: string) {
  const n = (Date.parse(date + 'T12:00:00Z') / 864e5) % 1000 | 0;
  const show = (id: number, name: string, ch: string, type: string, genres: string[], extra: any = {}) => ({ id, name, type, genres, runtime: 60, network: { id, name: ch, country: { code: 'DE' } }, externals: {}, image: null, ...extra });
  const e = (i: number, time: string, s: any, ep = '') => ({ id: n * 100 + i, airdate: date, airtime: time, airstamp: new Date(`${date}T${time}:00+01:00`).toISOString(), runtime: s.runtime, name: ep, season: 1, number: (n % 9) + 1, show: s });
  return [
    e(1, '07:00', show(901, 'Morgenmagazin', 'Das Erste', 'News', [])),
    e(2, '18:00', show(902, 'Die Testküche', 'VOX', 'Reality', ['Food'])),
    e(3, '20:15', show(903, 'Hafenkrimi Kiel', 'ZDF', 'Scripted', ['Crime', 'Drama']), 'Tod am Kai'),
    e(4, '20:15', show(904, 'Liebesinsel Deutschland', 'RTLZWEI', 'Reality', ['Romance'])),
    e(5, '22:10', show(905, 'Testshow Büßer-Camp', 'SAT.1', 'Reality', [])),
    e(6, '22:15', show(906, 'Testshow Versuchung', 'RTL', 'Reality', []), 'Die Nacht der Entscheidung'),
    e(7, '23:30', show(907, 'Weltall verstehen', 'ZDFinfo', 'Documentary', ['Science-Fiction'])),
    e(8, '16:00', show(908, 'Shopping Queen Test', 'VOX', 'Reality', [])),
    e(9, '20:15', show(909, 'Das Sommerhaus der Stars', 'RTL', 'Reality', [])),
    e(10, '21:00', show(910, 'Mord im Museum', 'Das Erste', 'Scripted', ['Crime'])),
  ];
}

// Mediathek-Treffer für Tests: Dokus, aber auch Nachrichten und Doppelungen, die herausgefiltert werden.
export function mockMediathek() {
  const now = Math.floor(Date.now() / 1000);
  const x = (h: number, topic: string, title: string, description = '', min = 44) => ({ id: topic + title + h, channel: 'NDR', topic, title, description, timestamp: now - h * 3600, duration: min * 60, url_website: 'https://www.ardmediathek.de/' });
  return [
    x(2, 'Hallo Niedersachsen', 'Hallo Niedersachsen vom 12.12.', 'Nachrichten aus dem Land.', 30),
    x(5, 'Die Nordreportage', 'Weihnachten auf der Hallig', 'Die Reportage begleitet eine Familie auf Hallig Hooge.', 29),
    x(6, 'Die Nordreportage', 'Weihnachten auf der Hallig (Audiodeskription)', '', 29),
    x(20, '45 Min', 'Das Geschäft mit dem Paket', 'Wie Paketboten arbeiten.'),
    x(30, 'NDR Talk Show', 'NDR Talk Show vom 11.12.', 'Gäste im Studio.', 120),
    x(52, 'Expeditionen ins Tierreich', 'Wildes Wattenmeer', 'Eine Dokumentation über das Leben im Watt.'),
    x(75, 'Panorama - die Reporter', 'Schulden mit 25', 'Junge Menschen und ihre Kredite.', 30),
    x(100, 'Die Nordstory', 'Leben am Nord-Ostsee-Kanal', 'Menschen am Kanal.', 58),
  ];
}
