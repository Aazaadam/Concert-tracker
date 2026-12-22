import { useState } from 'react'
import type { Artist } from '../lib/types'
import type { Live } from '../lib/live'
import { readHistory, type History } from '../lib/history'
import { dayMonth, monthYear } from '../lib/format'

interface Props {
  live: Live
  history: History | null
  setHistory: (h: History | null) => void
  artists: Artist[]
}

const n = (x: number) => x.toLocaleString('en-GB')
const MONTH = 31 * 864e5

/** Where the ranking comes from, and the way to make it exact. */
export function Listening({ live, history, setHistory, artists }: Props) {
  const [state, setState] = useState<'idle' | 'reading' | 'failed'>('idle')
  const readOn = live.spotify && new Date(live.spotify.readOn)
  const old = history && Date.now() - +new Date(history.to) > MONTH

  const pick = async (files: FileList | null) => {
    if (!files?.length) return
    setState('reading')
    try {
      setHistory(await readHistory([...files]))
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <h1>Your Spotify</h1>
      <ul className="rows facts-list">
        <li>
          <div>
            <h3>Artists found</h3>
            <p>{readOn
              ? `Read from your Spotify on ${dayMonth(readOn)}: yearly top songs, last month’s favourites and artists you follow.`
              : 'Your Spotify has not been read yet.'}</p>
          </div>
          <b>{n(artists.length)}</b>
        </li>
        {history && (
          <li>
            <div>
              <h3>Plays counted</h3>
              <p>{monthYear(new Date(history.from))} to {monthYear(new Date(history.to))}. Plays under 30 seconds don’t count.</p>
            </div>
            <b>{n(history.plays.reduce((t, [, c]) => t + c, 0))}</b>
          </li>
        )}
      </ul>

      <section className="exact">
        <h2>{history ? (old ? 'Your history is over a month old' : 'Your ranking is exact') : 'Get exact play counts'}</h2>
        {history
          ? <p>{old ? 'Ask Spotify for a new file and add it here to count your latest plays.' : 'Artists are ordered by how many times you have played them.'}</p>
          : <p>Spotify doesn’t share how often you’ve played an artist, so today’s order is an estimate. Your listening history file has every play.</p>}
        {(!history || old) && (
          <ol>
            <li>Open <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">Spotify’s privacy page</a> and request your extended streaming history.</li>
            <li>Spotify emails a download link, which can take up to 30 days.</li>
            <li>Add the zip file here. It stays on this device.</li>
          </ol>
        )}
        <div className="actions">
          <label className="btn">
            {state === 'reading' ? 'Counting plays…' : history ? 'Add a newer file' : 'Add history file'}
            <input type="file" accept=".zip,.json" multiple disabled={state === 'reading'} onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
          </label>
          {history && <button className="btn quiet" onClick={() => setHistory(null)}>Remove history</button>}
        </div>
        {state === 'failed' && <p role="alert">No plays found in that file. Choose the zip from Spotify, or a file named Streaming_History_Audio.</p>}
      </section>
    </>
  )
}
