// Reads Evenitto's public search (documented in evenitto.com/llms.txt), which answers in Markdown.

const MUSIC = /\b(concert|gig|live|band|dj|techno|house|trance|rave|club|party|festival|jazz|rock|pop|metal|punk|hip.?hop|r&b|soul|funk|folk|blues|reggae|orchest\w*|orkest|quartet|trio|album|tour|muziek|music|singer|songwriter|zanger\w*|persian|iranian)\b/i
const NOT_MUSIC = /\b(yoga|sound ?bath|cacao|tantric|breath\w*|meditat\w*|workshop|kids|kinder\w*|musical|ballet|comedy|cabaret|exhibition|expositie|lecture|lezing|quiz|market|markt|storytelling|poetry|cruise|dinner|brunch|speed ?dating|ecstatic dance|sound (concert|healing)|language|museum)\b/i
const SKIP_SECTIONS = new Set(['kids', 'theater', 'theatre', 'film', 'films', 'exhibitions', 'comedy', 'sports'])

const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** @returns {{id,title,url,start,time,venue,city,kind,priceFrom?,lineup?}[]} */
export function parse(markdown) {
  const out = []
  for (const block of markdown.split(/^## /m).slice(1)) {
    const head = block.match(/^\[(.+)\]\((https:\/\/evenitto\.com\/[^)\s]+)\)/)
    const when = block.match(/^- When: \w+ (\d{4}-\d\d-\d\d)(?: (\d\d:\d\d))?/m)
    const where = block.match(/^- Where: (.+)$/m)
    if (!head || !when || !where) continue
    let title = head[1].replace(/\\(.)/g, '$1').trim()
    const url = head[2]
    const section = url.split('/')[5]
    const text = block.replace(/^.*\n/, '').replace(/^- (When|Where|Price):.*$/gm, '')
    if (SKIP_SECTIONS.has(section) || NOT_MUSIC.test(title)) continue
    if (section !== 'live-music' && !MUSIC.test(`${title} ${text}`)) continue

    const place = where[1].split(', ')
    const city = place.pop()
    let venue = place.join(', ') || city
    // "Kovacs // Doornroosje Nijmegen": the venue is only in the title.
    const tail = title.match(/^(.+?) \/\/ (.+)$/)
    if (tail) {
      title = tail[1]
      if (venue === city) venue = tail[2].replace(new RegExp(` ${city}$`, 'i'), '')
    }
    const price = block.match(/^- Price: (?:(Free)|€([\d.,]+))/m)
    const late = when[2] && (when[2] >= '21:30' || when[2] < '05:00')
    // Only names after "line-up" are playing; elsewhere they are often just comparisons.
    const lineup = text.match(/\bline[- ]?up\b\W*([\s\S]{4,400})/i)?.[1].replace(/<[^>]*>|\s+/g, ' ').replace(/[\s\-]+$/, '')
    const kind = /\bfestival\b/i.test(title) ? 'festival'
      : /\b(party|rave|club ?night|afterparty)\b/i.test(title) || (late && /\b(dj|techno|house|trance|rave|party|club)\b/i.test(`${title} ${text}`)) ? 'party'
      : 'concert'
    out.push({
      id: url.split('/').pop(), title, url, start: when[1], time: when[2] ?? null, venue, city, kind,
      ...(lineup && { lineup }),
      ...(price && { priceFrom: price[1] ? 0 : Number(price[2].replace(/,/g, '')) }),
    })
  }
  return out
}

/** One entry per show: the same night is often listed twice under slightly different titles. */
export function dedupe(events) {
  const seen = new Map()
  for (const e of events) {
    const key = `${e.start}|${slug(e.city)}|${slug(e.title).split(' ').slice(0, 3).join(' ')}`
    const old = seen.get(key)
    if (!old || (old.venue === old.city && e.venue !== e.city) || (old.priceFrom === undefined && e.priceFrom !== undefined && e.venue !== e.city)) seen.set(key, e)
  }
  // "Kovacs" and "Kovacs in Nijmegen", same night and hall: keep the short one.
  const nights = new Map()
  for (const e of seen.values()) {
    const key = `${e.start}|${slug(e.city)}|${slug(e.venue)}`
    nights.set(key, [...(nights.get(key) ?? []), e])
  }
  const list = [...nights.values()].flatMap((all) => all.filter((e) => !all.some((o) => o !== e && slug(e.title).startsWith(`${slug(o.title)} `))))
  return list.sort((a, b) => `${a.start}${a.time}`.localeCompare(`${b.start}${b.time}`))
}
