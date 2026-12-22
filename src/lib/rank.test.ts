import { describe, expect, it } from 'vitest'
import { artistScore, foldTours, inWindow, orderShows, rankShows } from './rank'
import type { Artist, Show } from './types'

const artist = (id: string, p: Partial<Artist> = {}): Artist => ({
  id, name: id, genre: '', topRank: null, followed: false, likedSongs: 0, popularity: 50, ...p,
})
const venue = { name: 'V', city: 'C', lat: 52.37, lng: 4.9 }
const show = (id: string, artistIds: string[], day = 1): Show => ({
  id, kind: 'concert', artistIds, venue, start: new Date(2030, 0, day),
})
const city = { name: 'Amsterdam', lat: 52.37, lng: 4.9 }

describe('ranking', () => {
  it('puts a most-played niche artist above a superstar you only liked once', () => {
    expect(artistScore(artist('a', { topRank: 1, popularity: 10 }))).toBeGreaterThan(
      artistScore(artist('b', { likedSongs: 1, popularity: 100 })),
    )
  })
  it('uses popularity between equally played artists', () => {
    const artists = [artist('small', { popularity: 20 }), artist('big', { popularity: 90 })]
    const out = rankShows([show('1', ['small']), show('2', ['big'])], artists, new Set(), city)
    expect(out.map((s) => s.id)).toEqual(['2', '1'])
  })
  it('drops unknown artists and muted ones, keeping a shared bill', () => {
    const artists = [artist('a', { topRank: 1 }), artist('b')]
    const out = rankShows([show('1', ['a']), show('2', ['a', 'b']), show('3', ['x'])], artists, new Set(['a']), city)
    expect(out.map((s) => s.id)).toEqual(['2'])
    expect(out[0].artists.map((a) => a.id)).toEqual(['b'])
  })
  it('gives a touring artist one entry holding the other dates', () => {
    const artists = [artist('a', { topRank: 1 }), artist('b')]
    const out = foldTours(rankShows([show('1', ['a'], 2), show('2', ['a'], 4), show('3', ['b'])], artists, new Set(), city))
    expect(out.map((s) => s.id)).toEqual(['1', '3'])
    expect(out[0].more?.map((s) => s.id)).toEqual(['2'])
  })
  it('orders by date when asked', () => {
    const artists = [artist('a', { topRank: 1 }), artist('b')]
    const out = rankShows([show('late', ['a'], 9), show('early', ['b'], 2)], artists, new Set(), city)
    expect(orderShows(out, 'soonest').map((s) => s.id)).toEqual(['early', 'late'])
  })
})

describe('date windows', () => {
  const sunday = new Date(2030, 0, 6, 12)
  it('treats Sunday as part of the current weekend', () => {
    expect(inWindow(new Date(2030, 0, 6, 20), 'weekend', sunday)).toBe(true)
    expect(inWindow(new Date(2030, 0, 11, 20), 'weekend', sunday)).toBe(false)
  })
  it('never shows past dates', () => {
    expect(inWindow(new Date(2030, 0, 5), 'any', sunday)).toBe(false)
  })
})
