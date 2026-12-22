import { expect, it } from 'vitest'
import data from '../data/event-sources.json'
import { findListings, listings } from './listings'

const nijmegen = { name: 'Nijmegen', lat: 51.8426, lng: 5.8528 }
const all = { city: nijmegen, radius: 0, when: 'any', kind: 'all', query: '' } as const
const listedOn = new Date(2026, 11, 22, 12)

it('places every event in the file, with unique ids', () => {
  expect(listings).toHaveLength(data.seed_events.length)
  expect(new Set(listings.map((l) => l.id)).size).toBe(listings.length)
})
it('filters by distance and keeps date order', () => {
  expect(findListings(listings, { ...all, radius: 10 }, listedOn).map((l) => l.city)).toEqual(['Nijmegen'])
  const dates = findListings(listings, all, listedOn).map((l) => +l.date)
  expect(dates).toEqual([...dates].sort((a, b) => a - b))
})
it('keeps an event through its own day, then drops it', () => {
  const on = (d: number) => findListings(listings, all, new Date(2026, 11, d, 20)).some((l) => l.title === 'Shadmehr')
  expect(on(27)).toBe(true)
  expect(on(28)).toBe(false)
})
