import { useState } from 'react'
import type { Artist, RankedShow } from '../lib/types'
import { artistScore, reason } from '../lib/rank'
import { dayMonth } from '../lib/format'
import { Art } from '../components/Art'

interface Props {
  artists: Artist[]
  /** Every upcoming show, including those of muted artists. */
  shows: RankedShow[]
  muted: string[]
  onMute: (id: string) => void
  onOpen: (id: string) => void
}

export function Artists({ artists, shows, muted, onMute, onOpen }: Props) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const list = artists
    .filter((a) => !q || `${a.name} ${a.genre}`.toLowerCase().includes(q))
    .sort((a, b) => artistScore(b) - artistScore(a))

  return (
    <>
      <h1>Your artists</h1>
      <p className="lede">Everyone found in your Spotify, most important to you first. Mute an artist to hide their shows.</p>
      <div className="filters">
        <input id="find-artist" type="search" aria-label="Search artists" placeholder="Artist or genre" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <ol className="rows people">
        {list.map((a) => {
          const off = muted.includes(a.id)
          const next = shows
            .filter((s) => s.artistIds.includes(a.id))
            .sort((x, y) => +x.start - +y.start)[0]
          return (
            <li key={a.id} className={off ? 'off' : ''}>
              <Art seed={a.id} />
              <div className="who">
                <h3>{a.name}</h3>
                <p>{reason(a)} · {a.genre}</p>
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
      {list.length === 0 && <div className="empty"><h2>No artist by that name</h2></div>}
    </>
  )
}
