import type { RankedShow, ShowKind } from './types'

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', o)
const parts = { wd: f({ weekday: 'short' }), d: f({ day: 'numeric' }), m: f({ month: 'short' }) }

export const weekday = (d: Date) => parts.wd.format(d)
export const dayMonth = (d: Date) => `${parts.d.format(d)} ${parts.m.format(d)}`
export const longDate = (d: Date) => f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d)
export const startTime = (s: RankedShow) => (s.noTime ? 'time not listed' : time(s.start))
const time = (d: Date) => f({ hour: '2-digit', minute: '2-digit' }).format(d)
export const monthYear = (d: Date) => f({ month: 'long', year: 'numeric' }).format(d)
export const km = (n: number) => (n < 1 ? 'under 1\u00a0km' : `${Math.round(n)}\u00a0km`)
export const kindLabel: Record<ShowKind, string> = { concert: 'Concert', party: 'Party', festival: 'Festival' }
export const euro = (n: number) => `€${Number.isInteger(n) ? n : n.toFixed(2)}`
export const price = (s: RankedShow) =>
  s.resale ? 'Sold out, resale only' : s.soldOut ? 'Sold out' : s.priceFrom === undefined ? 'Price not listed' : `From\u00a0${euro(s.priceFrom)}`

/** Where to buy: the show's own ticket page, else the venue's site. Nothing once sold out, unless there is resale. */
export const ticketHref = (s: RankedShow) => (s.soldOut && !s.resale ? undefined : (s.ticketUrl ?? s.venue.url))

/** Evenitto makes smaller versions on request; other sites have one size. */
export const imageUrl = (src: string, width: number) =>
  /^https:\/\/evenitto\.com\/api\/listings\/[^/]+\/image\.webp$/.test(src) ? `${src}?w=${width}&q=70&format=webp` : src
