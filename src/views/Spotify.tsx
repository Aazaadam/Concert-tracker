import type { Artist } from '../lib/types'
import { Art } from '../components/Art'

export type Source = 'top' | 'followed' | 'liked' | 'history'

/** Whether an artist is found by any of the sources switched on. */
export const fromSources = (a: Artist, on: Source[]) =>
  (on.includes('top') && a.topRank !== null) ||
  (on.includes('followed') && a.followed) ||
  (on.includes('liked') && a.likedSongs > 0) ||
  on.includes('history')

const sources: [Source, string, string][] = [
  ['top', 'Most played', 'Your top artists on Spotify.'],
  ['followed', 'Followed', 'Everyone you follow, even if you rarely play them.'],
  ['liked', 'Liked songs', 'Any artist with a song in your library.'],
  ['history', 'Full listening history', 'Everyone you have ever played, with exact play counts. Needs the history file you can request from Spotify.'],
]

interface Props {
  connected: boolean
  setConnected: (c: boolean) => void
  on: Source[]
  toggle: (s: Source) => void
  artists: Artist[]
}

export function Spotify({ connected, setConnected, on, toggle, artists }: Props) {
  if (!connected)
    return (
      <div className="connect">
        <div>
        <h1>See who you love, live</h1>
        <p className="lede">Connect Spotify and the artists you play become a line-up of shows near you.</p>
        <button className="btn" onClick={() => { setConnected(true); location.hash = 'shows' }}>Connect Spotify</button>
        <p>Read-only: it never changes your library or playlists.</p>
        </div>
        <Art seed="connect" />
      </div>
    )
  return (
    <>
      <h1>Your Spotify</h1>
      <p className="lede">Choose which artists count.</p>
      <ul className="rows sources">
        {sources.map(([id, name, text]) => (
          <li key={id}>
            <label htmlFor={`src-${id}`}>
              <h3>{name}</h3>
              <p>{text}</p>
            </label>
            <b>{artists.filter((a) => fromSources(a, [id])).length}</b>
            <input id={`src-${id}`} type="checkbox" role="switch" checked={on.includes(id)} onChange={() => toggle(id)} />
          </li>
        ))}
      </ul>
      <button className="btn quiet" onClick={() => setConnected(false)}>Disconnect Spotify</button>
    </>
  )
}
