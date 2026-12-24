import { matchArtists, matchLineup, norm } from '../src/lib/match.ts'

/**
 * A search returns 20 events and shows a tour page once, so a show can drop out while it is still on.
 * Before one by the user's artists is removed, it is looked up again by artist and city.
 * @param search (q, city) => events
 */
export async function recheck(before, found, names, today, search) {
  const byName = new Map(names.map((n) => [norm(n), n]))
  const acts = (e) => [...new Set([...matchArtists(e.title, byName, e.city), ...matchLineup(e.lineup ?? '', byName)])]
  const same = (a, b) => a.start === b.start && norm(a.city) === norm(b.city)
  // Venue sites (with a source) list their whole programme, so what they drop is really gone.
  const missing = before.filter((e) => !e.source && e.start >= today).flatMap((e) => {
    const who = acts(e)
    return who.length && !found.some((f) => same(e, f) && acts(f).some((a) => who.includes(a))) ? [{ e, who }] : []
  })
  const back = []
  const gone = []
  for (const { e, who } of missing) {
    try {
      const hit = (await search(who[0], e.city)).find((f) => same(e, f) && acts(f).includes(who[0]))
      // The old id stays, so a saved show stays saved.
      if (hit) back.push({ ...hit, id: e.id })
      else gone.push(e)
    } catch {
      back.push(e) // could not check: better to show it than to lose it
    }
  }
  return { back, gone }
}
