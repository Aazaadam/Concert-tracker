import type { Artist, City, RankedShow, Show } from './types'

/** Most played first. Follows, then liked songs, only separate equal play counts. */
export function compareArtists(a: Artist, b: Artist): number {
  return b.plays - a.plays || (b.points ?? 0) - (a.points ?? 0) || +b.followed - +a.followed || b.likedSongs - a.likedSongs
}

/** By the most-played artist on each bill, then by how many you know, then by date. Unknown artists last. */
function compareShows(a: RankedShow, b: RankedShow): number {
  if (!a.artists.length || !b.artists.length) return b.artists.length - a.artists.length || +a.start - +b.start
  return compareArtists(a.artists[0], b.artists[0]) || b.artists.length - a.artists.length || +a.start - +b.start
}

export function reason(a: Artist): string {
  if (a.plays > 0) return `${a.plays.toLocaleString('en-GB')} ${a.plays === 1 ? 'play' : 'plays'}`
  if (a.topRank !== null) return `Your #${a.topRank} artist`
  if (a.followed) return 'You follow them'
  if (a.likedSongs > 0) return `${a.likedSongs} liked ${a.likedSongs === 1 ? 'song' : 'songs'}`
  return 'In your Spotify'
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** Joins shows to known, unmuted artists. Shows with none left are dropped unless keepUnknown, which still drops muted-only ones. */
export function rankShows(shows: Show[], artists: Artist[], muted: Set<string>, city: City, keepUnknown = false): RankedShow[] {
  const byId = new Map(artists.map((a) => [a.id, a]))
  return shows
    .map((s) => {
      const known = s.artistIds
        .map((id) => byId.get(id))
        .filter((a): a is Artist => !!a && !muted.has(a.id))
        .sort(compareArtists)
      return { ...s, artists: known, distanceKm: distanceKm(city, s.venue) }
    })
    .filter((s) => s.artists.length > 0 || (keepUnknown && s.artistIds.length === 0))
    .sort(compareShows)
}

export type When = 'any' | 'week' | 'weekend' | 'month' | 'quarter'

export function inWindow(d: Date, when: When, now = new Date()): boolean {
  if (d < now) return false
  if (when === 'any') return true
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const plus = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n)
  if (when === 'week') return d < plus(7)
  if (when === 'month') return d < plus(31)
  if (when === 'quarter') return d < plus(92)
  // Friday to Sunday; if the weekend has started, the one in progress.
  const day = today.getDay()
  const friday = day === 0 ? -2 : day === 6 ? -1 : 5 - day
  return d >= plus(friday) && d < plus(friday + 3)
}

export type Order = 'plays' | 'soonest' | 'nearest'

export function orderShows(shows: RankedShow[], order: Order): RankedShow[] {
  const by: Record<Order, (a: RankedShow, b: RankedShow) => number> = {
    plays: compareShows,
    soonest: (a, b) => +a.start - +b.start,
    nearest: (a, b) => a.distanceKm - b.distanceKm,
  }
  return [...shows].sort((a, b) => by[order](a, b) || +a.start - +b.start)
}

/** One entry per artist, led by the nearest date, so a tour cannot fill the bill. Festivals stay separate. */
export function foldTours(shows: RankedShow[]): RankedShow[] {
  const tours = new Map<string, RankedShow[]>()
  for (const s of shows) {
    const key = s.kind === 'festival' || !s.artists.length ? s.id : s.artists[0].id
    tours.set(key, [...(tours.get(key) ?? []), s])
  }
  return [...tours.values()].map((dates) => {
    const [first, ...more] = orderShows(dates, 'nearest')
    return { ...first, more }
  })
}
