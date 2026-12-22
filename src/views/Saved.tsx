import type { City, RankedShow } from '../lib/types'
import { orderShows } from '../lib/rank'
import { listings } from '../lib/listings'
import { ListingRow } from '../components/ListingRow'
import { ShowRow, type ShowActions } from '../components/ShowRow'

export function Saved({ shows, city, ...actions }: ShowActions & { shows: RankedShow[]; city: City }) {
  const list = orderShows(shows.filter((s) => actions.saved.includes(s.id)), 'soonest')
  const real = listings.filter((l) => actions.saved.includes(l.id)).map((l) => ({ at: +l.date, row: <ListingRow key={l.id} item={l} city={city} {...actions} /> }))
  const rows = [...list.map((s) => ({ at: +s.start, row: <ShowRow key={s.id} show={s} big {...actions} /> })), ...real].sort((a, b) => a.at - b.at)
  return (
    <>
      <h1>Saved shows</h1>
      {rows.length ? (
        <ol className="rows">{rows.map((r) => r.row)}</ol>
      ) : (
        <div className="empty">
          <h2>Nothing saved yet</h2>
          <p>Use the bookmark beside a show to keep it here, in date order.</p>
          <a className="btn" href="#shows">Browse shows</a>
        </div>
      )}
    </>
  )
}
