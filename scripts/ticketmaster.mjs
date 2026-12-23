// Reads Ticketmaster's Discovery API. The key comes from TICKETMASTER_KEY and must never be logged.

const HOME = { latlong: '51.8426,5.8528', radius: '150', unit: 'km' } // around Nijmegen
const EXTRAS = /\b(vip|parking|parkeren|upgrades?|package|packages|camping|hotel|lounge|hospitality|voucher|gift ?card|add-?on)\b/i

const slug = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Turns one API answer into listing rows. Drops cancelled shows, ticket extras and dates not set yet. */
export function toEvents(answer) {
  return (answer?._embedded?.events ?? []).flatMap((e) => {
    const venue = e._embedded?.venues?.[0]
    const start = e.dates?.start
    const lat = Number(venue?.location?.latitude), lng = Number(venue?.location?.longitude)
    if (!start?.localDate || start.dateTBA || start.dateTBD || !venue?.city?.name || !lat || !lng) return []
    if (['cancelled', 'canceled', 'postponed'].includes(e.dates?.status?.code) || EXTRAS.test(e.name)) return []
    if (!/^https:\/\//.test(e.url ?? '')) return []
    const acts = (e._embedded?.attractions ?? []).map((a) => a.name).filter(Boolean)
    const type = [e.classifications?.[0]?.subGenre?.name, e.classifications?.[0]?.genre?.name].join(' ')
    const time = start.localTime?.slice(0, 5) ?? null
    const price = Math.min(...(e.priceRanges ?? []).map((p) => p.min).filter((n) => n > 0))
    const kind = /\bfestival\b/i.test(`${e.name} ${type}`) ? 'festival'
      : /\b(party|rave|club ?night)\b/i.test(e.name) || (time && (time >= '21:30' || time < '05:00') && /dance|electronic/i.test(type)) ? 'party'
      : 'concert'
    return [{
      id: `tm-${e.id}`, title: e.name, url: e.url, start: start.localDate, time, venue: venue.name || venue.city.name, city: venue.city.name,
      lat, lng, kind, source: 'Ticketmaster', ...(acts.length && { acts }), ...(Number.isFinite(price) && { priceFrom: price }),
    }]
  })
}

/** One entry per show and hall: the same night is often sold under several names. The plainest name wins. */
export function dedupeTickets(events) {
  const seen = new Map()
  for (const e of events) {
    const key = `${e.start}|${slug(e.venue)}|${slug(e.acts?.[0] ?? e.title)}`
    const old = seen.get(key)
    if (!old || e.title.length < old.title.length) seen.set(key, e)
  }
  return [...seen.values()]
}

/** Adds a source to the list. A show in both keeps its first id, so saved shows survive, and links straight to the seller or venue. */
export function merge(list, tickets) {
  const used = new Set()
  const joined = list.flatMap((e) => {
    const title = ` ${slug(e.title)} `
    const t = tickets.find((t) => {
      if (t.start !== e.start) return false
      const halls = slug(e.venue).split(' ').filter((w) => w.length > 4)
      const place = slug(t.city) === slug(e.city) || halls.some((w) => slug(t.venue).split(' ').includes(w))
      return place && [t.title, ...(t.acts ?? [])].some((n) => title.includes(` ${slug(n)} `))
    })
    if (!t) return [e]
    if (used.has(t)) return [] // the same show listed twice
    used.add(t)
    return [{ ...e, ...t, id: e.id, priceFrom: t.priceFrom ?? e.priceFrom }]
  })
  const left = tickets.filter((t) => !used.has(t))
  return [...joined, ...left].sort((a, b) => `${a.start}${a.time}`.localeCompare(`${b.start}${b.time}`))
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Everything around home, plus each artist by name in nearby countries. Allowed: 5 calls a second, 5,000 a day. */
export async function fetchTickets(key, artists, periods) {
  const out = []
  let calls = 0, failed = 0
  async function ask(query) {
    await wait(230)
    calls++
    try {
      const params = new URLSearchParams({ locale: '*', classificationName: 'music', size: '200', sort: 'date,asc', ...query, apikey: key })
      const res = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?${params}`, { signal: AbortSignal.timeout(15000) })
      if (res.status === 401) throw Object.assign(new Error('Ticketmaster refused the key'), { stop: true })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const answer = await res.json()
      return { events: toEvents(answer), pages: answer.page?.totalPages ?? 1 }
    } catch (e) {
      if (e.stop) throw e
      failed++
      if (failed > 15) throw new Error('Ticketmaster failed too often')
      return { events: [], pages: 0 }
    }
  }
  for (const p of periods) {
    const when = { startDateTime: `${p.from}T00:00:00Z`, endDateTime: `${p.to}T23:59:59Z` }
    // The API serves at most 1,000 results per question: five pages.
    for (let page = 0, pages = 1; page < Math.min(pages, 5); page++) {
      const r = await ask({ ...HOME, ...when, page: String(page) })
      out.push(...r.events)
      pages = r.pages
    }
  }
  for (const name of artists) {
    const want = slug(name)
    const { events } = await ask({ keyword: name, countryCode: 'NL,BE,DE', size: '50' })
    out.push(...events.filter((e) => [e.title, ...(e.acts ?? [])].some((n) => ` ${slug(n)} `.includes(` ${want} `))))
  }
  return { events: dedupeTickets(out), calls, failed }
}
