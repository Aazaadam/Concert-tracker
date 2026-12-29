// Collects upcoming shows into public/events.json. Run: npm run events
import { readFile, writeFile } from 'node:fs/promises'
import { dedupe, parse } from './evenitto.mjs'
import { fetchTickets, merge } from './ticketmaster.mjs'
import { recheck } from './recheck.mjs'
import { sites } from './sites.mjs'

const big = ['nijmegen', 'arnhem', 'amsterdam', 'utrecht', 'rotterdam', 'eindhoven', 'den haag', 'düsseldorf', 'köln', 'cologne']
const small = ['tilburg', 'den bosch', 'haarlem', 'deventer', 'zwolle', 'apeldoorn', 'amersfoort', 'breda', 'wageningen', 'venlo', 'leiden']
const terms = ['live music', 'concert', 'techno party', 'club night line-up', 'festival']

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const now = new Date()
const day = (n) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n))
// Each search returns at most 20 events, so busy cities are asked per period.
const periods = [[0, 13], [14, 34], [35, 62], [63, 100], [101, 300]].map(([a, b]) => ({ from: day(a), to: day(b) }))

const jobs = [
  ...big.flatMap((city) => terms.flatMap((q) => periods.map((p) => ({ q, city, ...p })))),
  ...small.flatMap((city) => ['live music', 'concert'].map((q) => ({ q, city }))),
  ...['festival line-up', 'dance festival', 'techno line-up'].flatMap((q) => periods.map((p) => ({ q, ...p }))),
  ...['persian concert', 'persian party', 'iranian music'].map((q) => ({ q })),
]

// With a Spotify ranking present, each artist is also searched by name, anywhere.
const mine = await readFile(new URL('../public/my-spotify.json', import.meta.url), 'utf8').then((t) => JSON.parse(t).artists, () => [])
jobs.push(...mine.slice(0, 250).map((a) => ({ q: a.name, only: a.name.toLowerCase() })))

async function search(query) {
  const res = await fetch(`https://evenitto.com/.well-known/search?${new URLSearchParams({ market: 'nl', limit: '20', ...query })}`, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  // Cologne goes by three names; one spelling lets repeats be found.
  return parse(await res.text()).map((e) => (['Cologne', 'Keulen'].includes(e.city) ? { ...e, city: 'Köln' } : e))
}

const events = []
let failed = 0
async function worker() {
  for (let job; (job = jobs.shift()); ) {
    try {
      const { only, ...query } = job
      events.push(...(await search(query)).filter((e) => !only || `${e.title} ${e.lineup ?? ''}`.toLowerCase().includes(only)))
    } catch (e) {
      failed++
      console.error(`${job.q} ${job.city ?? ''}: ${e.message}`)
      if (failed > 15) jobs.length = 0
    }
  }
}
const total = jobs.length
const key = process.env.TICKETMASTER_KEY?.trim()
const before = await readFile(new URL('../public/events.json', import.meta.url), 'utf8').then((t) => JSON.parse(t).events, () => [])
/** A site that is down keeps the shows it had last time. */
async function visit(name) {
  try {
    const found = (await sites[name](before)).filter((e) => e.start >= day(0))
    if (!found.length) throw new Error('page had no shows, layout may have changed')
    return { found, note: `${name}: ${found.length}` }
  } catch (e) {
    const found = before.filter((x) => x.source === name && x.start >= day(0))
    return { found, note: `${name} FAILED (${e.message}), kept ${found.length} from last time` }
  }
}
const names = Object.keys(sites)
const [tickets, extra] = await Promise.all([
  key
    ? fetchTickets(key, mine.slice(0, 250).map((a) => a.name), periods).catch((e) => ({ events: [], error: e.message }))
    : { events: [], error: 'no TICKETMASTER_KEY set' },
  Promise.all(names.map(visit)),
  ...Array.from({ length: 6 }, worker),
])
const evenitto = dedupe(events)
if (failed > total / 4 || !evenitto.length) {
  console.error('Too many searches failed; keeping the existing file.')
  process.exit(1)
}
const listed = [tickets.events, ...extra.map((x) => x.found)].reduce(merge, evenitto)
const { back, gone } = await recheck(before, listed, mine.map((a) => a.name), day(0), (q, city) => search({ q, city: city.toLowerCase() }))
const list = [...listed, ...back].sort((a, b) => a.start.localeCompare(b.start))
await writeFile(
  new URL('../public/events.json', import.meta.url),
  `{"fetchedAt": "${now.toISOString()}", "events": [\n${list.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`,
)
console.log(`${list.length} shows. Evenitto: ${evenitto.length} from ${total} searches, ${failed} failed`)
const brief = (l) => l.map((e) => `${e.title}, ${e.city} ${e.start}`).join('; ')
if (back.length) console.log(`Looked up again and kept: ${brief(back)}`)
if (gone.length) console.log(`No longer listed: ${brief(gone)}`)
extra.forEach((x) => console.log(x.note))
console.log(tickets.error ? `Ticketmaster skipped: ${tickets.error}` : `Ticketmaster: ${tickets.events.length} from ${tickets.calls} searches, ${tickets.failed} failed`)
