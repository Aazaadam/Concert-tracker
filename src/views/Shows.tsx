import { useEffect, useState } from 'react'
import type { City, RankedShow, ShowKind } from '../lib/types'
import { foldTours, inWindow, orderShows, reason, type Order, type When } from '../lib/rank'
import { dayMonth, km, monthYear, weekday } from '../lib/format'
import { Art } from '../components/Art'
import { TicketLink } from '../components/TicketLink'
import { SaveButton } from '../components/SaveButton'
import { headline, isLong, moreDates, ShowRow, support, type ShowActions } from '../components/ShowRow'

interface Props extends ShowActions {
  shows: RankedShow[]
  cities: City[]
  city: City
  setCity: (c: string) => void
  /** Kilometres; 0 means no limit. */
  radius: number
  setRadius: (r: number) => void
  /** Real listings also hold shows by artists the user never played. */
  live: boolean
}

const kinds: [ShowKind | 'all', string][] = [
  ['all', 'All'], ['concert', 'Concerts'], ['party', 'Parties'], ['festival', 'Festivals'],
]

type Scope = 'mine' | 'persian' | 'all'
const scopes: [Scope, string][] = [['mine', 'My artists'], ['persian', 'Persian'], ['all', 'Everyone']]

const PAGE = 40

export function Shows({ shows, cities, city, setCity, radius, setRadius, live, ...actions }: Props) {
  const [kind, setKind] = useState<ShowKind | 'all'>('all')
  const [when, setWhen] = useState<When>('any')
  const [order, setOrder] = useState<Order>('plays')
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<Scope>('mine')
  const [limit, setLimit] = useState(PAGE)

  const q = query.trim().toLowerCase()
  const found = orderShows(
    shows.filter(
      (s) =>
        (scope === 'all' || (scope === 'persian' ? s.persian : s.artists.length > 0)) &&
        (kind === 'all' || s.kind === kind) &&
        (radius === 0 || s.distanceKm <= radius) &&
        inWindow(s.start, when) &&
        (!q || [s.title, s.venue.name, s.venue.city, ...s.artists.flatMap((a) => [a.name, a.genre])]
          .some((t) => t?.toLowerCase().includes(q))),
    ),
    order,
  )
  const total = found.length
  const reset = () => { setKind('all'); setWhen('any'); setQuery(''); setRadius(0) }
  useEffect(() => setLimit(PAGE), [kind, when, order, query, scope, radius, city])

  // Size only means something when the list runs from best match down.
  const billed = order === 'plays'
  const list = billed ? foldTours(found) : found
  const top = billed ? list.slice(0, 3) : []
  const rest = list.slice(top.length, limit)
  const groups: [string, RankedShow[]][] = []
  if (order === 'soonest') {
    for (const s of rest) {
      const label = monthYear(s.start)
      const last = groups.at(-1)
      if (last?.[0] === label) last[1].push(s)
      else groups.push([label, [s]])
    }
  } else if (rest.length) groups.push(['', rest])

  return (
    <>
      <h1 className="ask">
        <span>{total.toLocaleString('en-GB')} {total === 1 ? 'show' : 'shows'} near </span>
        <select id="city" aria-label="City" value={city.name} onChange={(e) => setCity(e.target.value)}>
          {cities.map((c) => <option key={c.name}>{c.name}</option>)}
        </select>
        <select id="radius" aria-label="Distance" value={radius} onChange={(e) => setRadius(+e.target.value)}>
          {[10, 25, 50, 100].map((r) => <option key={r} value={r}>within {r} km</option>)}
          <option value={0}>any distance</option>
        </select>
      </h1>

      <div className="filters">
        {live && (
          <div className="chips" role="group" aria-label="Whose shows">
            {scopes.map(([id, label]) => <button key={id} aria-pressed={scope === id} onClick={() => setScope(id)}>{label}</button>)}
          </div>
        )}
        <div className="chips" role="group" aria-label="Type">
          {kinds.map(([k, label]) => (
            <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{label}</button>
          ))}
        </div>
        <select id="when" aria-label="When" value={when} onChange={(e) => setWhen(e.target.value as When)}>
          <option value="any">Any date</option>
          <option value="week">Next 7 days</option>
          <option value="weekend">This weekend</option>
          <option value="month">Next month</option>
          <option value="quarter">Next 3 months</option>
        </select>
        <select id="order" aria-label="Order" value={order} onChange={(e) => setOrder(e.target.value as Order)}>
          <option value="plays">Most played first</option>
          <option value="soonest">Soonest first</option>
          <option value="nearest">Nearest first</option>
        </select>
        <input id="find" type="search" aria-label="Search shows" placeholder="Artist, venue, genre" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {top.length > 0 && (
        <ol className="top">
          {top.map((s) => (
            <li key={s.id}>
              <Art seed={s.artists[0]?.id ?? s.id} />
              <div className="bill">
                <p>{s.artists[0] ? reason(s.artists[0]) : 'Not in your Spotify'}</p>
                <h2 className={isLong(s) ? 'long' : undefined}><button className="open" onClick={() => actions.onOpen(s.id)}>{headline(s)}</button></h2>
                {support(s) && <p>{support(s)}</p>}
                <p className="facts">
                  <b>{weekday(s.start)} {dayMonth(s.start)}</b>
                  <span>{s.venue.name}, {s.venue.city} · {km(s.distanceKm)}</span>
                  <TicketLink show={s} name={headline(s)} />
                  {moreDates(s) && <span>{moreDates(s)}</span>}
                </p>
              </div>
              <SaveButton name={headline(s)} saved={actions.saved.includes(s.id)} onToggle={() => actions.onSave(s.id)} />
            </li>
          ))}
        </ol>
      )}
      {groups.map(([label, items]) => (
        <section key={label}>
          {label && <h2 className="month">{label}</h2>}
          <ol className="rows">
            {items.map((s, i) => <ShowRow key={s.id} show={s} big={billed && i < 5} {...actions} />)}
          </ol>
        </section>
      ))}

      {list.length > limit && (
        <button className="btn more" onClick={() => setLimit((n) => n + PAGE)}>Show {Math.min(PAGE, list.length - limit)} more</button>
      )}

      {total === 0 && (
        <div className="empty">
          <h2>No shows match</h2>
          <p>{scope === 'mine' && live ? 'Try a wider distance, or look at everyone’s shows.' : 'Try a wider distance or a later date.'}</p>
          <button className="btn" onClick={reset}>Clear filters</button>
        </div>
      )}
    </>
  )
}
