// Invented artists and shows, so the interface can be used before Spotify and
// a listings source are connected. Dates are relative to today.
import type { Artist, City, Show, ShowKind, Venue } from './types'

export const cities: City[] = [
  { name: 'Amsterdam', lat: 52.3702, lng: 4.8952 },
  { name: 'Rotterdam', lat: 51.9225, lng: 4.4792 },
  { name: 'Utrecht', lat: 52.0907, lng: 5.1214 },
  { name: 'The Hague', lat: 52.0705, lng: 4.3007 },
  { name: 'Eindhoven', lat: 51.4416, lng: 5.4697 },
]

const a = (
  id: string, name: string, genre: string, topRank: number | null,
  followed: boolean, likedSongs: number, popularity: number,
): Artist => ({ id, name, genre, topRank, followed, likedSongs, popularity })

export const artists: Artist[] = [
  a('velvet', 'Velvet Harbour', 'Indie pop', 1, true, 41, 78),
  a('nadir', 'Nadir Sol', 'Melodic techno', 2, true, 28, 71),
  a('okonkwo', 'Ada Okonkwo', 'Neo soul', 3, true, 33, 66),
  a('glass', 'Glass Parade', 'Electronic', 5, true, 19, 82),
  a('mirza', 'Mirza & The Low Tide', 'Psych rock', 7, false, 16, 44),
  a('kestrel', 'Kestrel', 'Drum and bass', 9, true, 12, 58),
  a('solene', 'Solène Marchetti', 'French pop', 12, true, 9, 63),
  a('dustbowl', 'Dustbowl Choir', 'Folk', 15, false, 11, 39),
  a('hexa', 'HEXA', 'House', 18, true, 8, 74),
  a('tomas', 'Tomas Rei', 'Bossa nova', 23, false, 7, 35),
  a('paperlung', 'Paper Lung', 'Post-punk', 29, false, 5, 47),
  a('moonrakers', 'The Moonrakers', 'Indie rock', 34, true, 4, 69),
  a('ysel', 'Ysel', 'Ambient', 41, false, 3, 28),
  a('bigsur', 'Big Sur Motel', 'Surf rock', null, true, 6, 52),
  a('calypso', 'Calypso Jones', 'Pop', null, true, 2, 94),
  a('ferro', 'Ferro', 'Techno', null, true, 0, 61),
  a('lumen', 'Lumen Kids', 'Synth pop', null, false, 3, 57),
  a('orrin', 'Orrin Blake', 'Singer-songwriter', null, false, 1, 49),
  a('tapes', 'Night Tapes FM', 'Lo-fi', null, false, 1, 31),
  a('zephyrine', 'Zephyrine', 'Trance', null, false, 0, 55),
]

const v = {
  ziggo: { name: 'Ziggo Dome', city: 'Amsterdam', lat: 52.3136, lng: 4.9371 },
  afas: { name: 'AFAS Live', city: 'Amsterdam', lat: 52.3122, lng: 4.9445 },
  paradiso: { name: 'Paradiso', city: 'Amsterdam', lat: 52.3622, lng: 4.8839 },
  melkweg: { name: 'Melkweg', city: 'Amsterdam', lat: 52.3647, lng: 4.8813 },
  shelter: { name: 'Shelter', city: 'Amsterdam', lat: 52.3843, lng: 4.9022 },
  bitterzoet: { name: 'Bitterzoet', city: 'Amsterdam', lat: 52.3777, lng: 4.8948 },
  patronaat: { name: 'Patronaat', city: 'Haarlem', lat: 52.3833, lng: 4.629 },
  tivoli: { name: 'TivoliVredenburg', city: 'Utrecht', lat: 52.0924, lng: 5.1135 },
  ahoy: { name: 'Rotterdam Ahoy', city: 'Rotterdam', lat: 51.8828, lng: 4.488 },
  maassilo: { name: 'Maassilo', city: 'Rotterdam', lat: 51.8968, lng: 4.493 },
  paard: { name: 'Paard', city: 'The Hague', lat: 52.0775, lng: 4.3075 },
  effenaar: { name: 'Effenaar', city: 'Eindhoven', lat: 51.4422, lng: 5.486 },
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
  s('concert', ['velvet'], v.ahoy, 26, 20, 48),
  s('party', ['nadir', 'ferro'], v.shelter, 11, 23, 24, { title: 'Undertow' }),
  s('concert', ['okonkwo'], v.paradiso, 38, 20, 32),
  s('concert', ['glass'], v.ziggo, 61, 20, 62),
  s('concert', ['mirza', 'bigsur'], v.melkweg, 6, 20, 21),
  s('party', ['kestrel'], v.maassilo, 18, 23, 27, { title: 'Rollers' }),
  s('concert', ['solene'], v.tivoli, 45, 20, 29),
  s('concert', ['dustbowl', 'orrin'], v.patronaat, 15, 20, 19),
  s('festival', ['hexa', 'glass', 'zephyrine', 'ferro'], v.maassilo, 83, 14, 55, { title: 'Dry Dock Festival' }),
  s('concert', ['tomas'], v.bitterzoet, 9, 20, 18),
  s('concert', ['paperlung'], v.paard, 31, 20, 17),
  s('concert', ['moonrakers'], v.tivoli, 52, 20, 34, { soldOut: true }),
  s('concert', ['ysel'], v.paradiso, 20, 19, 22),
  s('concert', ['bigsur'], v.effenaar, 13, 20, 16),
  s('concert', ['calypso'], v.ziggo, 97, 20, 74),
  s('party', ['hexa'], v.melkweg, 4, 23, 20, { title: 'Late Shift' }),
  s('concert', ['orrin'], v.paradiso, 3, 20, 20),
  s('party', ['zephyrine'], v.afas, 70, 22, 39, { title: 'Skyline' }),
  s('concert', ['tapes'], v.bitterzoet, 27, 20, 14),
]
