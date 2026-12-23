// Invented artists and shows, so the interface can be used before Spotify and
// a listings source are connected. Dates are relative to today.
import type { Artist, City, Show, ShowKind, Venue } from './types'

export const cities: City[] = [
  { name: 'Nijmegen', lat: 51.8426, lng: 5.8528 },
  { name: 'Arnhem', lat: 51.9851, lng: 5.8987 },
  { name: 'Amsterdam', lat: 52.3702, lng: 4.8952 },
  { name: 'Rotterdam', lat: 51.9225, lng: 4.4792 },
  { name: 'Utrecht', lat: 52.0907, lng: 5.1214 },
  { name: 'The Hague', lat: 52.0705, lng: 4.3007 },
  { name: 'Eindhoven', lat: 51.4416, lng: 5.4697 },
  { name: 'Düsseldorf', lat: 51.2277, lng: 6.7735 },
  { name: 'Cologne', lat: 50.9375, lng: 6.9603 },
]

const a = (
  id: string, name: string, genre: string, topRank: number | null,
  followed: boolean, likedSongs: number, plays: number,
): Artist => ({ id, name, genre, topRank, followed, likedSongs, plays })

export const artists: Artist[] = [
  a('velvet', 'Velvet Harbour', 'Indie pop', 1, true, 41, 1284),
  a('nadir', 'Nadir Sol', 'Melodic techno', 2, true, 28, 967),
  a('okonkwo', 'Ada Okonkwo', 'Neo soul', 3, true, 33, 903),
  a('glass', 'Glass Parade', 'Electronic', 5, true, 19, 711),
  a('mirza', 'Mirza & The Low Tide', 'Psych rock', 7, false, 16, 588),
  a('kestrel', 'Kestrel', 'Drum and bass', 9, true, 12, 492),
  a('solene', 'Solène Marchetti', 'French pop', 12, true, 9, 377),
  a('dustbowl', 'Dustbowl Choir', 'Folk', 15, false, 11, 316),
  a('hexa', 'HEXA', 'House', 18, true, 8, 264),
  a('tomas', 'Tomas Rei', 'Bossa nova', 23, false, 7, 198),
  a('paperlung', 'Paper Lung', 'Post-punk', 29, false, 5, 151),
  a('moonrakers', 'The Moonrakers', 'Indie rock', 34, true, 4, 122),
  a('ysel', 'Ysel', 'Ambient', 41, false, 3, 94),
  a('bigsur', 'Big Sur Motel', 'Surf rock', null, true, 6, 47),
  a('calypso', 'Calypso Jones', 'Pop', null, true, 2, 12),
  a('ferro', 'Ferro', 'Techno', null, true, 0, 0),
  a('lumen', 'Lumen Kids', 'Synth pop', null, false, 3, 21),
  a('orrin', 'Orrin Blake', 'Singer-songwriter', null, false, 1, 8),
  a('tapes', 'Night Tapes FM', 'Lo-fi', null, false, 1, 5),
  a('zephyrine', 'Zephyrine', 'Trance', null, false, 0, 2),
]

const v = {
  roosje: { name: 'Doornroosje', city: 'Nijmegen', lat: 51.844, lng: 5.853, url: 'https://www.doornroosje.nl' },
  luxor: { name: 'Luxor Live', city: 'Arnhem', lat: 51.9846, lng: 5.901, url: 'https://www.luxorlive.nl' },
  gelredome: { name: 'GelreDome', city: 'Arnhem', lat: 51.9628, lng: 5.8929, url: 'https://www.gelredome.nl' },
  ziggo: { name: 'Ziggo Dome', city: 'Amsterdam', lat: 52.3136, lng: 4.9371, url: 'https://www.ziggodome.nl' },
  afas: { name: 'AFAS Live', city: 'Amsterdam', lat: 52.3122, lng: 4.9445, url: 'https://www.afaslive.nl' },
  paradiso: { name: 'Paradiso', city: 'Amsterdam', lat: 52.3622, lng: 4.8839, url: 'https://www.paradiso.nl' },
  melkweg: { name: 'Melkweg', city: 'Amsterdam', lat: 52.3647, lng: 4.8813, url: 'https://www.melkweg.nl' },
  shelter: { name: 'Shelter', city: 'Amsterdam', lat: 52.3843, lng: 4.9022, url: 'https://www.iamsterdam.com/en/whats-on/calendar/nightlife/clubbing/shelter' },
  bitterzoet: { name: 'Bitterzoet', city: 'Amsterdam', lat: 52.3777, lng: 4.8948, url: 'https://www.bitterzoet.com' },
  patronaat: { name: 'Patronaat', city: 'Haarlem', lat: 52.3833, lng: 4.629, url: 'https://patronaat.nl' },
  tivoli: { name: 'TivoliVredenburg', city: 'Utrecht', lat: 52.0924, lng: 5.1135, url: 'https://www.tivolivredenburg.nl' },
  maassilo: { name: 'Maassilo', city: 'Rotterdam', lat: 51.8968, lng: 4.493, url: 'https://www.maassilo.com' },
  effenaar: { name: 'Effenaar', city: 'Eindhoven', lat: 51.4422, lng: 5.486, url: 'https://www.effenaar.nl' },
} satisfies Record<string, Venue>

const now = new Date()
let n = 0
/** Parties and festivals move on to the next Saturday. */
const toSaturday = (inDays: number) => (6 - ((now.getDay() + inDays) % 7)) % 7
const s = (
  kind: ShowKind, artistIds: string[], venue: Venue, inDays: number, hour: number,
  priceFrom: number, extra: Partial<Show> = {},
): Show => ({
  id: `s${++n}`, kind, artistIds, venue, priceFrom,
  start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + inDays + (kind === 'concert' ? 0 : toSaturday(inDays)), hour),
  ...extra,
})

export const shows: Show[] = [
  s('concert', ['velvet', 'lumen'], v.afas, 24, 20, 48),
  s('concert', ['velvet'], v.gelredome, 26, 20, 48),
  s('party', ['nadir', 'ferro'], v.shelter, 11, 23, 24, { title: 'Undertow' }),
  s('concert', ['okonkwo'], v.luxor, 38, 20, 32),
  s('concert', ['glass'], v.ziggo, 61, 20, 62),
  s('concert', ['mirza', 'bigsur'], v.roosje, 6, 20, 21),
  s('party', ['kestrel'], v.roosje, 18, 23, 27, { title: 'Rollers' }),
  s('concert', ['solene'], v.tivoli, 45, 20, 29),
  s('concert', ['dustbowl', 'orrin'], v.patronaat, 15, 20, 19),
  s('festival', ['hexa', 'glass', 'zephyrine', 'ferro'], v.maassilo, 83, 14, 55, { title: 'Dry Dock Festival' }),
  s('concert', ['tomas'], v.luxor, 9, 20, 18),
  s('concert', ['paperlung'], v.roosje, 31, 20, 17),
  s('concert', ['moonrakers'], v.tivoli, 52, 20, 34, { soldOut: true }),
  s('concert', ['ysel'], v.paradiso, 20, 19, 22),
  s('concert', ['bigsur'], v.effenaar, 13, 20, 16),
  s('concert', ['calypso'], v.ziggo, 97, 20, 74),
  s('party', ['hexa'], v.melkweg, 4, 23, 20, { title: 'Late Shift' }),
  s('concert', ['orrin'], v.paradiso, 3, 20, 20),
  s('party', ['zephyrine'], v.afas, 70, 22, 39, { title: 'Skyline' }),
  s('concert', ['tapes'], v.bitterzoet, 27, 20, 14),
]
