export const GENRES = ['Reality', 'Krimi', 'Thriller', 'Sci-Fi', 'Drama', 'Comedy', 'Doku', 'Mystery'];
export const MOODS = ['trashig', 'lustig', 'spannend', 'entspannt', 'anspruchsvoll', 'gruselig'];
export const TOPICS = ['Dating-Shows', 'Promi-Shows', 'Reality-Wettkämpfe', 'Doku-Soaps', 'Auswanderer', 'Weltraum', 'Wissenschaft', 'Geschichte', 'Natur', 'Technik', 'Reisen', 'Familie', 'True Crime', 'Kochen'];
export const NOGOS = ['Horror & Grusel', 'Kochshows', 'Überlänge (über 2 Std)', 'Albernes'];
// Deine Reality-Formate: werden im Schnellstart vorgeschlagen.
export const MY_SHOWS: { q: string; list: 'watching' | 'watch' }[] = [
  { q: 'Das große Promi-Büßen', list: 'watching' },
  { q: 'Temptation Island VIP', list: 'watching' },
  { q: 'Forsthaus Rampensau Germany', list: 'watching' },
  { q: 'Prominent verwandt', list: 'watch' },
];

// Bekannte deutsche Trash-TV-Formate: werden bei Trash-TV-Fokus gezielt gesucht und vorgeschlagen.
export const TRASH_SEEDS = [
  'Das Sommerhaus der Stars', 'Kampf der Realitystars', 'Ich bin ein Star – Holt mich hier raus!', 'Promis unter Palmen',
  'Promi Big Brother', 'Love Island', 'Are You The One?', 'Der Bachelor', 'Die Bachelorette', 'Ex on the Beach',
  'Make Love, Fake Love', 'Prominent getrennt', 'Reality Queens auf Safari', 'Couple Challenge', 'Princess Charming',
  'Prince Charming', 'Temptation Island', 'Die Wollnys', 'Diese Ochsenknechts', 'Germany\'s Next Topmodel',
  'Too Hot to Handle Germany', 'Love Is Blind Germany', 'Das große Promi-Büßen', 'Forsthaus Rampensau Germany',
];
/** Private Sender mit viel Trash-TV */
export const TRASH_CHANNELS = /^(rtl ?zwei|rtl2|rtl|vox|sat\.?1|prosieben|sixx|kabel ?eins|nitro|super rtl|joyn|rtl\+)/i;
