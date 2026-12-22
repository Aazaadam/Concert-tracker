import { describe, expect, it } from 'vitest'
import { foldTours, inWindow, orderShows, rankShows } from './rank'
import type { Artist, Show } from './types'

const artist = (id: string, p: Partial<Artist> = {}): Artist => ({
  id, name: id, genre: '', topRank: null, followed: false, likedSongs: 0, plays: 0, ...p,
})
const venue = { name: 'V', city: 'C', lat: 52.37, lng: 4.9 }
const show = (id: string, artistIds: string[], day = 1): Show => ({
  id, kind: 'concert', artistIds, venue, start: new Date(2030, 0, day),
})
const city = { name: 'Amsterdam', lat: 52.37, lng: 4.9 }

describe('ranking', () => {
  it('orders by total plays, whatever else is true of the artist', () => {
    const artists = [artist('fan', { plays: 40, followed: true, likedSongs: 30, topRank: 1 }), artist('most', { plays: 41 })]
    const out = rankShows([show('1', ['fan']), show('2', ['most'])], artists, new Set(), city)
    expect(out.map((s) => s.id)).toEqual(['2', '1'])
  })
  it('separates equal play counts by follow', () => {
    const artists = [artist('a', { plays: 5 }), artist('b', { plays: 5, followed: true })]
    const out = rankShows([show('1', ['a']), show('2', ['b'])], artists, new Set(), city)
    expect(out.map((s) => s.id)).toEqual(['2', '1'])
  })
  it('drops unknown artists and muted ones, keeping a shared bill', () => {
    const artists = [artist('a', { plays: 9 }), artist('b')]
    const out = rankShows([show('1', ['a']), show('2', ['a', 'b']), show('3', ['x'])], artists, new Set(['a']), city)
    expect(out.map((s) => s.id)).toEqual(['2'])
    expect(out[0].artists.map((a) => a.id)).toEqual(['b'])
  })
  it('gives a touring artist one entry holding the other dates', () => {
    const artists = [artist('a', { plays: 9 }), artist('b')]
    const out = foldTours(rankShows([show('1', ['a'], 2), show('2', ['a'], 4), show('3', ['b'])], artists, new Set(), city))
    expect(out.map((s) => s.id)).toEqual(['1', '3'])
    expect(out[0].more?.map((s) => s.id)).toEqual(['2'])
  })
  it('leads a tour with its nearest date', () => {
    const far = { ...show('far', ['a'], 1), venue: { ...venue, lat: 51 } }
    const out = foldTours(rankShows([far, show('near', ['a'], 9)], [artist('a')], new Set(), city))
    expect(out[0].id).toBe('near')
    expect(out[0].more?.map((s) => s.id)).toEqual(['far'])
  })
  it('orders by date when asked', () => {
    const artists = [artist('a', { plays: 9 }), artist('b')]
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
