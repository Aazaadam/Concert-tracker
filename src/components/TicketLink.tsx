import type { RankedShow } from '../lib/types'
import { euro, price, ticketHref } from '../lib/format'

/** The price as a link to buy, or plain text when sold out or there is nowhere to send you. */
export function TicketLink({ show, name }: { show: RankedShow; name: string }) {
  const href = ticketHref(show)
  if (!href) return <span>{price(show)}</span>
  return (
    <a className="tickets" href={href} target="_blank" rel="noreferrer" aria-label={`Tickets for ${name}, ${price(show)}, ${show.source ? `on ${show.source.name}, ` : ''}opens in a new tab`}>
      {show.resale ? 'Sold out, resale' : 'Tickets'}{!show.resale && show.priceFrom !== undefined && ` from\u00a0${euro(show.priceFrom)}`}
    </a>
  )
}
