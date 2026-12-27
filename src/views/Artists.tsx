import { useState } from 'react'
import type { Artist, RankedShow } from '../lib/types'
import { compareArtists, reason } from '../lib/rank'
import { dayMonth } from '../lib/format'
import { Art } from '../components/Art'

interface Props {
  artists: Artist[]
  /** Every upcoming show, including those of muted artists. */
  shows: RankedShow[]
  muted: string[]
  estimated: boolean
  onMute: (id: string) => void
  onOpen: (id: string) => void
}

export function Artists({ artists, shows, muted, estimated, onMute, onOpen }: Props) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const [limit, setLimit] = useState(100)
  const list = artists
    .filter((a) => !q || `${a.name} ${a.genre}`.toLowerCase().includes(q))
    .sort(compareArtists)

  return (
    <>
      <h1>Your artists</h1>
      <p className="lede">Everyone found in your Spotify, the ones you’ve played most first.{estimated && ' The order is an estimate until you add your listening history.'} Mute an artist to hide their shows.</p>
      <div className="filters">
        <input id="find-artist" type="search" aria-label="Search artists" placeholder="Find an artist" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <ol className="rows people">
        {list.slice(0, limit).map((a) => {
          const off = muted.includes(a.id)
          const next = shows
            .filter((s) => s.artistIds.includes(a.id))
            .sort((x, y) => +x.start - +y.start)[0]
          return (
            <li key={a.id} className={off ? 'off' : ''}>
              <b className="place">{a.topRank ?? '–'}</b>
              <Art seed={a.id} />
              <div className="who">
                <h3>{a.name}</h3>
                {a.topRank === null && <p>{reason(a)}</p>}
                {a.genre && <p>{a.genre}</p>}
              </div>
              <p className="why">
                {next && !off
                  ? <button className="link" onClick={() => onOpen(next.id)}>{dayMonth(next.start)}, {next.venue.name}</button>
                  : off ? 'Muted' : 'No shows listed'}
              </p>
              <button className="btn quiet" aria-pressed={off} aria-label={`${off ? 'Unmute' : 'Mute'} ${a.name}`} onClick={() => onMute(a.id)}>
                {off ? 'Unmute' : 'Mute'}
              </button>
            </li>
          )
        })}
      </ol>
      {list.length > limit && <button className="btn more" onClick={() => setLimit((n) => n + 100)}>Show 100 more</button>}
      {list.length === 0 && <div className="empty"><h2>No artist by that name</h2></div>}
    </>
  )
}
