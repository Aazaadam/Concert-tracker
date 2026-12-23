// Collects upcoming shows into public/events.json. Run: npm run events
import { readFile, writeFile } from 'node:fs/promises'
import { dedupe, parse } from './evenitto.mjs'
import { fetchTickets, merge } from './ticketmaster.mjs'

const big = ['nijmegen', 'arnhem', 'amsterdam', 'utrecht', 'rotterdam', 'eindhoven', 'den haag']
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

const events = []
let failed = 0
async function worker() {
  for (let job; (job = jobs.shift()); ) {
    try {
      const { only, ...query } = job
      const res = await fetch(`https://evenitto.com/.well-known/search?${new URLSearchParams({ market: 'nl', limit: '20', ...query })}`, { signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      events.push(...parse(await res.text()).filter((e) => !only || `${e.title} ${e.lineup ?? ''}`.toLowerCase().includes(only)))
    } catch (e) {
      failed++
      console.error(`${job.q} ${job.city ?? ''}: ${e.message}`)
      if (failed > 15) jobs.length = 0
    }
  }
}
const total = jobs.length
const key = process.env.TICKETMASTER_KEY?.trim()
const [tickets] = await Promise.all([
  key
    ? fetchTickets(key, mine.slice(0, 250).map((a) => a.name), periods).catch((e) => ({ events: [], error: e.message }))
    : { events: [], error: 'no TICKETMASTER_KEY set' },
  ...Array.from({ length: 6 }, worker),
])
const evenitto = dedupe(events)
const list = merge(evenitto, tickets.events)
if (failed > total / 4 || !evenitto.length) {
  console.error('Too many searches failed; keeping the existing file.')
  process.exit(1)
}
await writeFile(
  new URL('../public/events.json', import.meta.url),
  `{"fetchedAt": "${now.toISOString()}", "events": [\n${list.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`,
)
console.log(`${list.length} shows. Evenitto: ${evenitto.length} from ${total} searches, ${failed} failed`)
console.log(tickets.error ? `Ticketmaster skipped: ${tickets.error}` : `Ticketmaster: ${tickets.events.length} from ${tickets.calls} searches, ${tickets.failed} failed`)
