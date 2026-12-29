import { deviceKeys } from './device'
import { codeOf, unseal } from './seal'
import data from '../data/event-sources.json'
import type { History } from './history'
import { matchArtists, matchLineup, norm } from './match'
import { compareArtists } from './rank'
import type { Artist, Show, ShowKind } from './types'

interface EventRow {
  id: string; title: string; url: string; start: string; time: string | null
  venue: string; city: string; kind: ShowKind; priceFrom?: number; lineup?: string
  /** Set by Ticketmaster, which knows the exact spot and who is playing. */
  lat?: number; lng?: number; acts?: string[]; source?: string; soldOut?: boolean; resale?: boolean; persian?: boolean; image?: string
}
export interface MySpotify {
  readOn: string
  artists: { name: string; points: number; followed: boolean }[]
}
export interface Live {
  fetchedAt: Date
  events: EventRow[]
  spotify: MySpotify | null
}

/** Listings give a city, not coordinates, so distance is measured to the city centre. */
const places: Record<string, [number, number]> = {
  Nijmegen: [51.8426, 5.8528], Arnhem: [51.9851, 5.8987], Amsterdam: [52.3702, 4.8952], Utrecht: [52.0907, 5.1214],
  Rotterdam: [51.9225, 4.4792], Eindhoven: [51.4416, 5.4697], 'Den Haag': [52.0705, 4.3007], 'The Hague': [52.0705, 4.3007],
  Tilburg: [51.5555, 5.0913], 'Den Bosch': [51.6978, 5.3037], "'s-Hertogenbosch": [51.6978, 5.3037], Haarlem: [52.3874, 4.6462],
  Deventer: [52.2661, 6.1552], Zwolle: [52.5168, 6.083], Apeldoorn: [52.2112, 5.9699], Amersfoort: [52.1561, 5.3878],
  Breda: [51.5719, 4.7683], Wageningen: [51.9692, 5.6654], Venlo: [51.3704, 6.1724], Leiden: [52.1601, 4.497],
  Groningen: [53.2194, 6.5665], Maastricht: [50.8514, 5.691], Enschede: [52.2215, 6.8937], Hengelo: [52.2659, 6.7931],
  Almere: [52.3508, 5.2647], Amstelveen: [52.3114, 4.8701], Zoetermeer: [52.0607, 4.494], Dordrecht: [51.8133, 4.6901],
  Leeuwarden: [53.2012, 5.7999], Zaandam: [52.442, 4.8292], Hilversum: [52.2292, 5.1669], Delft: [52.0116, 4.3571],
  Aalsmeer: [52.264, 4.7624], Ede: [52.0402, 5.6649], Doetinchem: [51.9647, 6.2938],
  Veenendaal: [52.0286, 5.5589], Gouda: [52.0115, 4.7105], Purmerend: [52.505, 4.9597], Uden: [51.6608, 5.6194], Oss: [51.765, 5.5181],
  Emmen: [52.7858, 6.8976], Roosendaal: [51.5308, 4.4653], Terneuzen: [51.3354, 3.8278], 'Den Helder': [52.9563, 4.7608],
  Weert: [51.2517, 5.7067], Drachten: [53.1121, 6.0989], Hoofddorp: [52.3061, 4.6907], Lelystad: [52.5185, 5.4714],
  Rosmalen: [51.7167, 5.3653], Druten: [51.8886, 5.6053], Goirle: [51.5208, 5.0667], Culemborg: [51.9554, 5.2278], Zutphen: [52.1385, 6.2014],
  Katwijk: [52.2, 4.4], Sneek: [53.0323, 5.6602], Soest: [52.1733, 5.2917], Kampen: [52.555, 5.9111], Groenlo: [52.0417, 6.6111],
  Sassenheim: [52.225, 4.5222], Rijen: [51.5908, 4.9194], Hulst: [51.2804, 4.0529], Assen: [52.9928, 6.5642], IJsselstein: [52.02, 5.0431],
  Zeist: [52.0906, 5.2332], Dresden: [51.0504, 13.7373], Magdeburg: [52.1205, 11.6276], Leipzig: [51.3397, 12.3731], Bremen: [53.0793, 8.8017],
  Nürnberg: [49.4521, 11.0767], Bonn: [50.7374, 7.0982], Bochum: [51.4818, 7.2162], Trier: [49.75, 6.6371], Neuss: [51.2042, 6.6879],
  Hagen: [51.3671, 7.4633], Witten: [51.4437, 7.3529], Hilden: [51.1714, 6.9393], Oostende: [51.2154, 2.9287], Brugge: [51.2093, 3.2247],
  Brussel: [50.8503, 4.3517], Vorst: [50.8117, 4.3183], Forest: [50.8117, 4.3183], Elsene: [50.8333, 4.3667], Deurne: [51.2211, 4.4656],
  Aachen: [50.7753, 6.0839], Osnabrück: [52.2799, 8.0472], 'Übach-Palenberg': [50.9167, 6.1167], Genk: [50.9655, 5.5004], Leuven: [50.8798, 4.7005],
  Elst: [51.9198, 5.8419], Venray: [51.5267, 5.9747], Best: [51.5075, 5.3903], Rijswijk: [52.0368, 4.3252], Alkmaar: [52.6324, 4.7534],
  Wuppertal: [51.2562, 7.1508], Hürth: [50.8778, 6.8761], Offenbach: [50.0956, 8.7761],
  Hamburg: [53.5511, 9.9937], Hannover: [52.3759, 9.732], Münster: [51.9607, 7.6261], Köln: [50.9375, 6.9603], Cologne: [50.9375, 6.9603],
  Düsseldorf: [51.2277, 6.7735], Essen: [51.4556, 7.0116], Dortmund: [51.5136, 7.4653], Oberhausen: [51.4963, 6.8638],
  Berlin: [52.52, 13.405], München: [48.1372, 11.5755], Munich: [48.1372, 11.5755], Frankfurt: [50.1109, 8.6821], Mainz: [49.9929, 8.2473],
  Wiesbaden: [50.0782, 8.2398], Gießen: [50.5841, 8.6784], Stuttgart: [48.7758, 9.1829],
  Gent: [51.0543, 3.7174], Bruxelles: [50.8503, 4.3517], Brussels: [50.8503, 4.3517], Antwerpen: [51.2194, 4.4025], Antwerp: [51.2194, 4.4025],
  Paris: [48.8566, 2.3522], London: [51.5074, -0.1278],
}

const PERSIAN = /\b(persian|persisch\w*|perzisch\w*|iranian|iraans\w*|nowruz|norooz|yalda)\b/i

function day(d: string, time: string | null): Date {
  const [y, m, n] = d.split('-').map(Number)
  const [h, min] = time ? time.split(':').map(Number) : [23, 59]
  return new Date(y, m - 1, n, h, min)
}

/** Merges the Spotify ranking with exact play counts when a history file was added. */
export function buildArtists(spotify: MySpotify | null, history: History | null): Artist[] {
  const all = new Map<string, Artist>()
  const get = (name: string) => {
    const id = norm(name) || name
    if (!all.has(id)) all.set(id, { id, name, genre: '', topRank: null, followed: false, likedSongs: 0, plays: 0, points: 0 })
    return all.get(id)!
  }
  spotify?.artists.forEach((a) => {
    const x = get(a.name)
    x.points = Math.max(x.points!, a.points)
    x.followed ||= a.followed
  })
  history?.plays.forEach(([name, n]) => (get(name).plays += n))
  return [...all.values()].sort(compareArtists).map((a, i) => ({ ...a, topRank: a.plays || a.points ? i + 1 : null }))
}

/** Evenitto serves each listing's picture under the listing's own name. */
function imageOf(e: EventRow): string | undefined {
  if (e.image) return e.image.startsWith('https://') ? e.image : undefined
  const name = e.url.match(/^https:\/\/evenitto\.com\/.*\/([\w-]+)$/)?.[1]
  return name && `https://evenitto.com/api/listings/${name}/image.webp`
}

export function buildShows(events: EventRow[], artists: Artist[]): Show[] {
  const byName = new Map(artists.map((a) => [a.id, a.id]))
  const shows = events.flatMap((e): Show[] => {
    const at = e.lat !== undefined && e.lng !== undefined ? [e.lat, e.lng] : places[e.city]
    if (!at) return []
    const acts = (e.acts ?? []).filter((a) => byName.has(norm(a))).map(norm)
    return [{
      id: e.id, kind: e.kind, title: e.title, artistIds: [...new Set([...acts, ...matchArtists(e.title, byName, e.city), ...matchLineup(e.lineup ?? '', byName)])],
      venue: { name: e.venue, city: e.city, lat: at[0], lng: at[1] },
      start: day(e.start, e.time), noTime: !e.time, priceFrom: e.priceFrom, ticketUrl: e.url, source: { name: e.source ?? 'Evenitto' }, soldOut: e.soldOut, resale: e.resale, image: imageOf(e),
      persian: e.persian || PERSIAN.test(e.title),
    }]
  })
  // The hand-collected list, except where the same act is already listed that day.
  for (const e of data.seed_events) {
    const src = data.sources.find((s) => s.id === e.source_ids[0])
    const at = places[e.city]
    const words = norm(e.title).split(' ').filter((w) => w.length > 3)
    const dup = events.some((x) => x.start === e.date && x.city === e.city && words.filter((w) => norm(x.title).split(' ').includes(w)).length >= Math.min(2, words.length))
    if (!src || !at || dup) continue
    shows.push({
      id: `list-${e.date}-${src.id}`, kind: /\bparty\b/i.test(`${e.title} ${e.venue}`) ? 'party' : 'concert',
      title: e.title, persian: src.category === 'persian', artistIds: matchArtists(e.title, byName, e.city),
      venue: { name: e.venue, city: e.city, lat: at[0], lng: at[1] },
      start: day(e.date, null), noTime: true, ticketUrl: src.url, source: { name: src.name, trust: src.trustpilot },
    })
  }
  return shows
}

type Loaded = Live | { code: string } | 'offline' | null

/** Always asks the server for the newest lists: GitHub Pages lets browsers keep a copy for 10 minutes.
 * Private hosting has the plain files beside the page. The public website has only the locked one. */
export async function loadLive(): Promise<Loaded> {
  const get = (f: string) => fetch(f, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  const live = (d: { fetchedAt: string; events: EventRow[] }, spotify: Live['spotify']): Live => ({ fetchedAt: new Date(d.fetchedAt), events: d.events, spotify })
  const [ev, spotify] = await Promise.all([get('./events.json'), get('./my-spotify.json')])
  if (ev?.events) return live(ev, spotify)
  if (import.meta.env.DEV) return null
  const box = await get('./sealed.json')
  if (!box) return 'offline'
  try {
    const keys = await deviceKeys()
    const data = await unseal(box, keys) as { fetchedAt: string; events: EventRow[]; spotify: Live['spotify'] } | null
    return data ? live(data, data.spotify) : { code: await codeOf(keys.publicKey) }
  } catch {
    return 'offline'
  }
}
