import type { Artist, City, RankedShow, Show } from './types'

/** How much this user cares about an artist, 0-100, from Spotify signals only. */
export function affinity(a: Artist): number {
  const played = a.topRank === null ? 0 : Math.max(20, 80 - (a.topRank - 1) * 1.2)
  const followed = a.followed ? 10 : 0
  const liked = Math.min(10, a.likedSongs)
  return played + followed + liked
}

/** The user's own listening leads; overall popularity nudges the order. */
export function artistScore(a: Artist): number {
  return affinity(a) * 0.85 + a.popularity * 0.15
}

export function reason(a: Artist): string {
  if (a.topRank !== null) return `Your #${a.topRank} artist`
  if (a.followed) return 'You follow them'
  if (a.likedSongs > 0) return `${a.likedSongs} liked ${a.likedSongs === 1 ? 'song' : 'songs'}`
  return 'You’ve played them'
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** Joins shows to known, unmuted artists. Shows with none left are dropped. */
export function rankShows(shows: Show[], artists: Artist[], muted: Set<string>, city: City): RankedShow[] {
  const byId = new Map(artists.map((a) => [a.id, a]))
  return shows
    .map((s) => {
      const known = s.artistIds
        .map((id) => byId.get(id))
        .filter((a): a is Artist => !!a && !muted.has(a.id))
        .sort((a, b) => artistScore(b) - artistScore(a))
      // Each extra artist you know on the bill lifts the show slightly.
      const score = known.length ? artistScore(known[0]) + Math.min(2, known.length - 1) : 0
      return { ...s, artists: known, score, distanceKm: distanceKm(city, s.venue) }
    })
    .filter((s) => s.artists.length > 0)
    .sort((a, b) => b.score - a.score || +a.start - +b.start)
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

export type Order = 'you' | 'popular' | 'soonest' | 'nearest'

export function orderShows(shows: RankedShow[], order: Order): RankedShow[] {
  const popularity = (s: RankedShow) => Math.max(...s.artists.map((a) => a.popularity))
  const by: Record<Order, (a: RankedShow, b: RankedShow) => number> = {
    you: (a, b) => b.score - a.score,
    popular: (a, b) => popularity(b) - popularity(a),
    soonest: (a, b) => +a.start - +b.start,
    nearest: (a, b) => a.distanceKm - b.distanceKm,
  }
  return [...shows].sort((a, b) => by[order](a, b) || +a.start - +b.start)
}

/** One entry per artist, so a tour cannot fill the top of the bill. Festivals stay separate. */
export function foldTours(shows: RankedShow[]): RankedShow[] {
  const lead = new Map<string, RankedShow>()
  for (const s of shows) {
    const key = s.kind === 'festival' ? s.id : s.artists[0].id
    const first = lead.get(key)
    if (first) first.more!.push(s)
    else lead.set(key, { ...s, more: [] })
  }
  return [...lead.values()]
}
