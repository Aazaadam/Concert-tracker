import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { readHistory, countPlays } from './history'
import { buildArtists, buildShows } from './live'
import { matchArtists, matchLineup, norm } from './match'
// @ts-expect-error plain script without types
import { dedupe, parse } from '../../scripts/evenitto.mjs'
// @ts-expect-error plain script without types
import { recheck } from '../../scripts/recheck.mjs'
// @ts-expect-error plain script without types
import { doornroosje, shareImage, volek } from '../../scripts/sites.mjs'
// @ts-expect-error plain script without types
import { merge, toEvents, dedupeTickets } from '../../scripts/ticketmaster.mjs'
// @ts-expect-error plain script without types
import { rankListening } from '../../scripts/listening.mjs'

const names = ['Muse', 'Nu', 'LP', 'TOTO', 'Iron & Wine', 'Röyksopp', 'Argy', 'Dire Straits', 'Fleetwood Mac', 'Charlie Cunningham', 'Kevin de Vries', 'The Gathering', 'ABBA', 'James Blunt']
const by = new Map(names.map((n) => [norm(n), n]))
const m = (t: string, city = '') => matchArtists(t, by, city)

describe('matching titles to artists', () => {
  it.each([
    ['Royksopp', ['Röyksopp']],
    ['Iron & Wine', ['Iron & Wine']],
    ['James Blunt — Airplane Mode Tour', ['James Blunt']],
    ['The Gathering - Try Out Show', ['The Gathering']],
    ['Balagan World presents Argy | Antwerp Expo | Feb 12', ['Argy']],
    ['Klubnacht with Alicia Hahn, Kevin de Vries', ['Kevin de Vries']],
    ['LP', ['LP']],
  ])('finds the act in %s', (title, want) => expect(m(title)).toEqual(want))
  it.each([
    'John Legend - Muse Tour', 'Muster | Nu / groove metal', 'Totoly Live Presents – TOTO', 'A Tribute to ABBA',
    'Gruppo Sportivo and Dire Straits', 'Blackbird — Fleetwood Mac: 50 Years of Rumours', 'Museum Night',
  ])('ignores %s', (title) => expect(m(title)).toEqual([]))
})

describe('line-ups', () => {
  const block = (text: string) => `## [Loud Night](https://evenitto.com/nl/en/live-music/gigs/x1)\n\n- When: Fri 2030-01-04 20:00 (Europe/Amsterdam)\n- Where: V, Arnhem\n\n${text}`
  it('finds artists after "line-up" only', () => {
    expect(matchLineup(parse(block('For fans of LP. LINE-UP: Foo 22:00 | Röyksopp live'))[0].lineup, by)).toEqual(['Röyksopp'])
    expect(parse(block('For fans of Röyksopp'))[0].lineup).toBeUndefined()
  })
})

describe('Ticketmaster', () => {
  const tm = (p = {}) => ({
    id: 'a1', name: 'James Blunt: Airplane Mode', url: 'https://www.ticketmaster.nl/event/a1',
    dates: { start: { localDate: '2030-02-20', localTime: '20:00:00' }, status: { code: 'onsale' } }, priceRanges: [{ min: 45.5 }],
    _embedded: { venues: [{ name: 'Ziggo Dome', city: { name: 'Amsterdam' }, location: { latitude: '52.3138', longitude: '4.9372' } }], attractions: [{ name: 'James Blunt' }, { name: 'LP' }] }, ...p,
  })
  const read = (...events: object[]) => toEvents({ _embedded: { events } })
  const old = { id: 'jb', title: 'James Blunt — Airplane Mode Tour', url: 'https://evenitto.com/x', start: '2030-02-20', time: '20:00', venue: 'Ziggo Dome', city: 'Amsterdam', kind: 'concert' as const, priceFrom: 45 }
  it('reads shows, leaving out cancelled ones and extras', () => {
    expect(read(tm(), tm({ name: 'James Blunt VIP Package' }), tm({ dates: { start: { localDate: '2030-02-20' }, status: { code: 'cancelled' } } }))).toHaveLength(1)
    expect(read(tm())[0]).toMatchObject({ id: 'tm-a1', time: '20:00', lat: 52.3138, priceFrom: 45.5, acts: ['James Blunt', 'LP'] })
    expect(toEvents({ page: { totalElements: 0 } })).toEqual([])
  })
  it('keeps one entry per night', () => expect(dedupeTickets(read(tm(), tm({ id: 'a2', name: 'James Blunt' }))).map((e: { title: string }) => e.title)).toEqual(['James Blunt']))
  it('joins a show listed in both places, keeping the saved id', () => {
    const out = merge([old], read(tm()))
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ id: 'jb', source: 'Ticketmaster', url: 'https://www.ticketmaster.nl/event/a1' })
    expect(merge([old, { ...old, id: 'again', title: 'James Blunt in Amsterdam' }], read(tm()))).toHaveLength(1)
    expect(merge([{ ...old, start: '2030-02-21' }], read(tm()))).toHaveLength(2)
  })
  it('knows support acts from the bill', () => {
    const artists = buildArtists({ readOn: '', artists: [{ name: 'LP', points: 1, followed: true }] }, null)
    const show = buildShows(read(tm()), artists).find((s) => s.id === 'tm-a1')
    expect(show?.artistIds).toEqual(['lp'])
    expect(show?.venue.lat).toBe(52.3138)
  })
})

describe('programme pages', () => {
  const dr = (n: string, d: string, more = '') => `<a href="https://www.doornroosje.nl/event/${n}/" class="x"><div class="c-program__date">${d}</div><span class="c-program__title--main">${n} &amp; co</span>${more}</a>`
  it('reads Doornroosje, carrying the day over and marking sold-out shows', () => {
    const out = doornroosje(`<h2 class="c-program__month">januari 2030</h2>${dr('a', '<span>zo</span><span>10</span><span>jan</span>', '<div class="c-program__status">Uitverkocht | resale tickets</div>')}${dr('b', '', '<div class="c-program__info">\n Merleyn </div>')}${dr('c', '', '<div class="c-program__status">Verplaatst</div>')}`)
    expect(out).toHaveLength(2)
    expect(out[0]).toMatchObject({ id: 'dr-a', title: 'a & co', start: '2030-01-10', venue: 'Doornroosje', soldOut: true, resale: true })
    expect(out[1]).toMatchObject({ start: '2030-01-10', venue: 'Merleyn' })
    expect(out[1].soldOut).toBeUndefined()
  })
  it('reads Volek, taking the town from the title', () => {
    const card = (t: string) => `<div class="wpem-event-box-col"><a href="https://volek.events/event/x/"></a><div data-event-date="2030-03-06"></div><h3 class="wpem-heading-text">${t}</h3><span class="wpem-event-date-time-text">Saturday, March 6 2030</span> RAI Amsterdam , Netherlands</div>`
    expect(volek(card('Concert in Family Gala in Köln'))[0]).toMatchObject({ city: 'Köln' })
    expect(volek(card('Ebi &amp; Band Live in Amsterdam'))[0]).toMatchObject({ acts: ['Ebi', 'Band'], city: 'Amsterdam', venue: 'RAI Amsterdam', start: '2030-03-06', persian: true })
  })
})

describe('looking up shows that dropped out', () => {
  const e = (id: string, title: string, start = '2030-03-13', more = {}) => ({ id, title, start, city: 'Köln', venue: 'Arena', ...more })
  const run = (before: object[], found: object[], search: () => Promise<object[]>) => recheck(before, found, ['Teddy Swims'], '2030-01-01', search)
  const old = e('old', 'Teddy Swims')
  it('keeps one that is still listed on another page, with its id', async () => {
    const out = await run([old], [], async () => [e('other', 'Teddy Swims', '2030-03-10'), e('new', 'Teddy Swims · The UGLY Tour', '2030-03-13', { url: 'new' })])
    expect(out).toMatchObject({ back: [{ id: 'old', url: 'new' }], gone: [] })
  })
  it('drops one that is really gone, and keeps it when the check fails', async () => {
    expect(await run([old], [], async () => [])).toMatchObject({ back: [], gone: [{ id: 'old' }] })
    expect(await run([old], [], async () => { throw new Error() })).toMatchObject({ back: [old], gone: [] })
  })
  it('asks only for missing future shows by the user\u2019s artists', async () => {
    let asked = 0
    const before = [old, e('past', 'Teddy Swims', '2029-01-01'), e('x', 'Someone Else'), e('v', 'Teddy Swims', '2030-05-01', { source: 'Doornroosje' })]
    expect(await run(before, [e('new', 'Teddy Swims: Tour')], async () => { asked++; return [] })).toEqual({ back: [], gone: [] })
    expect(asked).toBe(0)
  })
})

describe('pictures', () => {
  it('uses the site\u2019s own picture, or the one Evenitto keeps for a listing', () => {
    const e = { id: 'a', title: 'X', start: '2030-01-01', time: null, venue: 'V', city: 'Nijmegen', kind: 'concert' as const }
    const image = (more: object) => buildShows([{ ...e, url: 'https://evenitto.com/nl/en/live-music/gigs/x-1', ...more }], [])[0].image
    expect(image({})).toBe('https://evenitto.com/api/listings/x-1/image.webp')
    expect(image({ image: 'https://a.nl/b.jpg' })).toBe('https://a.nl/b.jpg')
    expect(image({ image: 'http://a.nl/b.jpg' })).toBeUndefined()
    expect(image({ url: 'https://other.nl/x' })).toBeUndefined()
    expect(shareImage('<meta property="og:image" content="https://a.nl/b.jpg?x=1&amp;y=2" />')).toBe('https://a.nl/b.jpg?x=1&y=2')
  })
})

const row = (artist: string, ts: string, ms = 60000) => ({ ts, ms_played: ms, master_metadata_album_artist_name: artist, master_metadata_track_name: 't' })

describe('listening history', () => {
  it('counts replays, skips short plays and repeats of the same row', () => {
    const a = [row('A', '2026-01-01T10:00:00Z'), row('A', '2026-01-02T10:00:00Z'), row('A', '2026-01-03T10:00:00Z', 5000), row('B', '2025-01-01T10:00:00Z')]
    expect(countPlays([a, a])).toEqual({ plays: [['A', 2], ['B', 1]], from: '2025-01-01', to: '2026-01-02' })
  })
  it('reads the zip Spotify sends, ignoring other files', async () => {
    const zip = zipSync({
      'Spotify Extended Streaming History/Streaming_History_Audio_2026_1.json': strToU8(JSON.stringify([row('A', '2026-01-01T10:00:00Z')])),
      'Spotify Extended Streaming History/ReadMe.pdf': strToU8('x'),
    })
    expect((await readHistory([new File([zip as BlobPart], 'my_data.zip')])).plays).toEqual([['A', 1]])
  })
  it('reads the short account file', async () => {
    const f = new File([JSON.stringify([{ endTime: '2026-01-01 10:00', artistName: 'A', trackName: 't', msPlayed: 40000 }])], 'StreamingHistory0.json')
    expect((await readHistory([f])).plays).toEqual([['A', 1]])
  })
  it('refuses a file without plays', () => expect(readHistory([new File(['{}'], 'x.json')])).rejects.toThrow())
})

describe('real data', () => {
  const spotify = { readOn: '2026-12-22', artists: [{ name: 'Alpha', points: 9, followed: false }, { name: 'B', points: 5, followed: true }, { name: 'C', points: 0, followed: true }] }
  it('lets exact plays outrank the estimate', () => {
    expect(buildArtists(spotify, null).map((a) => [a.name, a.topRank])).toEqual([['Alpha', 1], ['B', 2], ['C', null]])
    expect(buildArtists(spotify, { plays: [['b', 3]], from: '', to: '' })[0].name).toBe('B')
  })
  it('skips places it cannot locate', () => {
    const e = { id: '1', title: 'Alpha', url: 'https://x', start: '2030-01-01', time: '20:00', venue: 'V', kind: 'concert' as const }
    const shows = buildShows([{ ...e, city: 'Nijmegen' }, { ...e, id: '2', city: 'Nowhere' }], buildArtists(spotify, null))
    expect(shows.filter((s) => !s.id.startsWith('list-')).map((s) => [s.id, s.artistIds])).toEqual([['1', ['alpha']]])
  })
  it('adds each month to the estimate', () => {
    const one = { years: { 2026: [['A'], ['B', 'C']] }, months: { '2026-11': ['B'] }, followed: ['D'] }
    expect(rankListening(one).map((a: { name: string; points: number }) => [a.name, a.points])).toEqual([['B', 199], ['A', 100], ['C', 50], ['D', 0]])
    expect(rankListening({ ...one, months: { ...one.months, '2026-12': ['A', 'B'] } })[0].points).toBe(295)
  })
  it('drops a repeat with a longer title in the same hall', () => {
    const e = (title: string, venue = 'V') => ({ title, venue, city: 'C', start: '2030-01-01', time: null })
    expect(dedupe([e('Kovacs in Nijmegen'), e('Kovacs'), e('Kovacs', 'W'), e('Kovacsz')])).toHaveLength(2)
  })
  it('parses nothing from an empty answer', () => expect(dedupe(parse('No events found.'))).toEqual([]))
})
