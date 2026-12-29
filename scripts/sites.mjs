// Reads the public programme pages of Doornroosje and Volek: names, dates, places and links only.
// Checked 23 Dec 2026: their robots.txt and terms allow it. Partyflock, Radio Javan and Posttick turn automated
// visitors away, so they are left out until they give permission.

const AGENT = 'concert-tracker/1.0 (personal use)'
const COMEDY = /stand-?up|comedy/i
const pad = (n) => String(n).padStart(2, '0')
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—' }
const decode = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : (entities[n] ?? m)))
const text = (s = '') => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
const slug = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const kindOf = (s) => (/\bfestival\b/i.test(s) ? 'festival' : /part(y|ies)\b|\brave\b|club ?night|\bdisco\b|\bdj\b|\bnye\b|silvester(?!konzert)|house classix/i.test(s) ? 'party' : 'concert')

const NL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']

export function doornroosje(html) {
  const out = []
  for (const block of html.split('c-program__month">').slice(1)) {
    const [, month, year] = block.match(/^\s*([a-z]+) (\d{4})/i) ?? []
    const m = NL.indexOf(month?.toLowerCase()) + 1
    if (!m) continue
    let day = 0
    for (const [, url, body] of block.matchAll(/<a href="(https:\/\/www\.doornroosje\.nl\/event\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      // Later shows on the same day carry no date of their own.
      day = Number(body.match(/c-program__date"><span>[^<]*<\/span><span>(\d+)/)?.[1] ?? day)
      const main = text(body.match(/title--main">([\s\S]*?)<\/span>/)?.[1])
      const small = text(body.match(/title--small">([\s\S]*?)<\/span>/)?.[1])
      const status = text(body.match(/c-program__status">([\s\S]*?)<\/div>/)?.[1])
      if (!day || !main || /verplaatst|afgelast|geannuleerd/i.test(status)) continue
      const room = text(body.match(/c-program__info ?">([\s\S]*?)<\/div>/)?.[1])
      const title = small ? `${main} ${/^[+(]/.test(small) ? '' : '– '}${small}` : main
      out.push({
        id: `dr-${url.split('/').at(-2)}`, title, acts: [main], url, start: `${year}-${pad(m)}-${pad(day)}`, time: null,
        venue: room || 'Doornroosje', city: 'Nijmegen', kind: kindOf(title), source: 'Doornroosje',
        ...(/uitverkocht/i.test(status) && { soldOut: true, ...(/resale/i.test(status) && { resale: true }) }),
      })
    }
  }
  return out
}

/** The picture an event page offers for sharing. */
export const shareImage = (html) => decode(html.match(/<meta property="og:image" content="(https:\/\/[^"]+)"/)?.[1] ?? '') || undefined

export function volek(html) {
  return html.split('wpem-event-box-col').slice(1).flatMap((b) => {
    const start = b.match(/data-event-date="(\d{4}-\d\d-\d\d)"/)?.[1]
    const url = b.match(/https:\/\/volek\.events\/event\/[^"]+/)?.[0]
    const title = text(b.match(/wpem-heading-text">([\s\S]*?)<\/h3>/)?.[1])
    const about = [...b.matchAll(/event_listing_category-([a-z-]+)/g)].map((x) => x[1])
    // The town is only in the title; "in Holland" is no use for a distance.
    const city = title.match(/.* in ([^()]+?)(?: \(.*\))?$/i)?.[1]
    if (!start || !url || !city || about.includes('movie') || COMEDY.test(title)) return []
    const venue = text(b.split('wpem-event-date-time-text').at(-1).replace(/^[^>]*>/, '')).match(/\d{4} (.+?) ?, /)?.[1] ?? city
    const image = decode(b).match(/https:\/\/volek\.events\/wp-content\/uploads\/[^'")\s]+\.(?:jpe?g|png|webp)/i)?.[0]
    const act = title.replace(/( live)? in (?!.* in )[^()]+(\(.*\))?$/i, '')
    const kind = kindOf(title)
    return [{ id: `vk-${url.split('/').at(-2)}`, title, acts: act.split(/ & | and |, /), url, start, time: null, venue, city, kind, source: 'Volek', persian: true, ...(image && { image }) }]
  })
}

async function page(url) {
  const res = await fetch(url, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

export const sites = {
  Doornroosje: async (before) => {
    // Pictures are only on the event pages, so each page is opened once, when the event is new.
    const known = new Map(before.filter((e) => e.image !== undefined).map((e) => [e.url, e.image]))
    const list = doornroosje(await page('https://www.doornroosje.nl/'))
    const left = list.filter((e) => !known.has(e.url))
    const look = async () => {
      for (let e; (e = left.shift()); ) await page(e.url).then((html) => known.set(e.url, shareImage(html) ?? ''), () => {})
    }
    await Promise.all([look(), look(), look()])
    return list.map((e) => (known.has(e.url) ? { ...e, image: known.get(e.url) } : e))
  },
  Volek: async () => {
    const out = []
    for (const [i, country] of ['netherlands', 'germany', 'belgium'].entries()) {
      if (i) await new Promise((r) => setTimeout(r, 20000)) // their robots.txt asks for 20 seconds
      out.push(...volek(await page(`https://volek.events/${country}`)))
    }
    return [...new Map(out.map((e) => [e.id, e])).values()]
  },
}
