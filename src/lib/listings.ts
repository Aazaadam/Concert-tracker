// Real events from the hand-collected list in src/data/event-sources.json.
// They carry no artist match or start time, so they are kept apart from ranked shows.
import data from '../data/event-sources.json'
import { distanceKm, inWindow, type When } from './rank'
import type { City, ShowKind } from './types'

export interface Listing {
  id: string
  title: string
  kind: ShowKind
  venue: string
  city: string
  /** End of the event's day, so it stays listed until the day is over. */
  date: Date
  lat: number
  lng: number
  source: { name: string; url: string; sells: boolean; trust?: { score: number; reviews: number } }
}

/** The list has no coordinates. These are approximate, good enough for distance filters. */
const places: Record<string, [number, number]> = {
  'Club Panama': [52.3745, 4.9345],
  'RAI Amsterdam': [52.3413, 4.8886],
  'Lindenberg Cultuurhuis': [51.847, 5.868],
  'Nieuwe Luxor Theater': [51.907, 4.4925],
  'Sartory Saal': [50.9405, 6.944],
}
const cityCentres: Record<string, [number, number]> = {
  Amsterdam: [52.3702, 4.8952], Rotterdam: [51.9225, 4.4792], Nijmegen: [51.8426, 5.8528], Köln: [50.9375, 6.9603],
}

export const listings: Listing[] = data.seed_events.flatMap((e) => {
  const src = data.sources.find((s) => s.id === e.source_ids[0])
  const at = places[e.venue] ?? cityCentres[e.city]
  if (!src || !at) return []
  const [y, m, d] = e.date.split('-').map(Number)
  return {
    id: `listing-${e.date}-${e.source_ids[0]}`,
    title: e.title,
    kind: /\bparty\b/i.test(`${e.title} ${e.venue}`) ? 'party' as const : 'concert' as const,
    venue: e.venue,
    city: e.city,
    date: new Date(y, m - 1, d, 23, 59),
    lat: at[0],
    lng: at[1],
    source: { name: src.name, url: src.url, sells: src.type === 'ticket_seller', trust: src.trustpilot },
  }
})

export function findListings(
  all: Listing[],
  f: { city: City; radius: number; when: When; kind: ShowKind | 'all'; query: string },
  now = new Date(),
): Listing[] {
  const q = f.query.trim().toLowerCase()
  return all
    .filter(
      (l) =>
        inWindow(l.date, f.when, now) &&
        (f.kind === 'all' || l.kind === f.kind) &&
        (f.radius === 0 || distanceKm(f.city, l) <= f.radius) &&
        (!q || `${l.title} ${l.venue} ${l.city} ${l.source.name}`.toLowerCase().includes(q)),
    )
    .sort((a, b) => +a.date - +b.date)
}
