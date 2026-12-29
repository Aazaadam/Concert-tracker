import type { RankedShow } from '../lib/types'
import { norm } from '../lib/match'
import { dayMonth, km, kindLabel, weekday } from '../lib/format'
import { reason } from '../lib/rank'
import { Picture } from './Art'
import { TicketLink } from './TicketLink'
import { SaveButton } from './SaveButton'

export interface ShowActions {
  saved: string[]
  onSave: (id: string) => void
  onOpen: (id: string) => void
}

/** Festivals go by their own name; everything else by the artist you know best. */
export const headline = (s: RankedShow) => ((s.kind === 'festival' || !s.artists.length) && s.title ? s.title : s.artists[0].name)

/** Long titles need smaller poster type to stay readable. */
export const isLong = (s: RankedShow) => headline(s).length > 28

export function support(s: RankedShow): string {
  // A real listing's own title says more than a guess at who supports whom.
  if (s.source && s.kind !== 'festival')
    return s.artists.length && s.title && norm(s.title) !== norm(headline(s)) ? s.title : ''
  const rest = s.kind === 'festival' ? s.artists : s.artists.slice(1)
  const names = rest.map((a) => a.name).join(', ')
  if (s.kind === 'party' && s.title) return `at ${s.title}${names ? `, with ${names}` : ''}`
  return names && `with ${names}`
}

export const moreDates = (s: RankedShow) =>
  s.more?.length ? `Also ${s.more.slice(0, 3).map((m) => `${dayMonth(m.start)} at ${m.venue.name}`).join(', ')}${s.more.length > 3 ? ` and ${s.more.length - 3} more` : ''}` : ''

export function ShowRow({ show, big, saved, onSave, onOpen }: ShowActions & { show: RankedShow; big?: boolean }) {
  const name = headline(show)
  const extra = support(show)
  return (
    <li className={big ? 'row big' : 'row'}>
      <div className="when">
        <Picture show={show} />
        <time dateTime={show.start.toISOString()}>
          <b>{dayMonth(show.start)}</b>
          {weekday(show.start)}
        </time>
      </div>
      <div className="who">
        <h3 className={isLong(show) ? 'long' : undefined}>
          <button className="open" onClick={() => onOpen(show.id)}>{name}</button>
        </h3>
        <p>
          {extra && <>{extra}<br /></>}
          {show.venue.name}, {show.venue.city} · {km(show.distanceKm)}
          {moreDates(show) && <><br />{moreDates(show)}</>}
        </p>
      </div>
      <p className="why">
        <b>{show.artists[0] ? reason(show.artists[0]) : 'Not in your Spotify'}</b>
        <span>{kindLabel[show.kind]} · <TicketLink show={show} name={name} /></span>
      </p>
      <SaveButton name={name} saved={saved.includes(show.id)} onToggle={() => onSave(show.id)} />
    </li>
  )
}
