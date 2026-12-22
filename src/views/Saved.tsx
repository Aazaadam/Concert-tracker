import type { RankedShow } from '../lib/types'
import { orderShows } from '../lib/rank'
import { ShowRow, type ShowActions } from '../components/ShowRow'

export function Saved({ shows, ...actions }: ShowActions & { shows: RankedShow[] }) {
  const list = orderShows(shows.filter((s) => actions.saved.includes(s.id)), 'soonest')
  return (
    <>
      <h1>Saved shows</h1>
      {list.length ? (
        <ol className="rows">{list.map((s) => <ShowRow key={s.id} show={s} big {...actions} />)}</ol>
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
