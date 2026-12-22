import type { RankedShow } from '../lib/types'
import { dayMonth, km, kindLabel, weekday } from '../lib/format'
import { reason } from '../lib/rank'
import { TicketLink } from './TicketLink'
import { SaveButton } from './SaveButton'

export interface ShowActions {
  saved: string[]
  onSave: (id: string) => void
  onOpen: (id: string) => void
}

/** Festivals go by their own name; everything else by the artist you know best. */
export const headline = (s: RankedShow) => (s.kind === 'festival' && s.title ? s.title : s.artists[0].name)

export function support(s: RankedShow): string {
  const rest = s.kind === 'festival' ? s.artists : s.artists.slice(1)
  const names = rest.map((a) => a.name).join(', ')
  if (s.kind === 'party' && s.title) return `at ${s.title}${names ? `, with ${names}` : ''}`
  return names && `with ${names}`
}

export const moreDates = (s: RankedShow) =>
  s.more?.length ? `Also ${s.more.map((m) => `${dayMonth(m.start)} at ${m.venue.name}`).join(', ')}` : ''

export function ShowRow({ show, big, saved, onSave, onOpen }: ShowActions & { show: RankedShow; big?: boolean }) {
  const name = headline(show)
  const extra = support(show)
  return (
    <li className={big ? 'row big' : 'row'}>
      <time dateTime={show.start.toISOString()}>
        <b>{dayMonth(show.start)}</b>
        {weekday(show.start)}
      </time>
      <div className="who">
        <h3>
          <button className="open" onClick={() => onOpen(show.id)}>{name}</button>
        </h3>
        <p>
          {extra && <>{extra}<br /></>}
          {show.venue.name}, {show.venue.city} · {km(show.distanceKm)}
          {moreDates(show) && <><br />{moreDates(show)}</>}
        </p>
      </div>
      <p className="why">
        <b>{reason(show.artists[0])}</b>
        <span>{kindLabel[show.kind]} · <TicketLink show={show} name={name} /></span>
      </p>
      <SaveButton name={name} saved={saved.includes(show.id)} onToggle={() => onSave(show.id)} />
    </li>
  )
}
