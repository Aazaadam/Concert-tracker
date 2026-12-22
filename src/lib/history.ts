// Counts plays per artist from the files Spotify sends on request (zip or JSON). Runs in the browser.
import { unzip } from 'fflate'

export interface History {
  /** Artist name to number of plays. */
  plays: [string, number][]
  /** Date of the newest play, YYYY-MM-DD. */
  to: string
  from: string
}

type Row = {
  ts?: string; ms_played?: number; master_metadata_album_artist_name?: string | null; master_metadata_track_name?: string | null
  endTime?: string; msPlayed?: number; artistName?: string; trackName?: string
}

/** Spotify itself counts a stream from 30 seconds. */
const MIN_MS = 30_000

export function countPlays(files: Row[][]): History {
  const seen = new Set<string>()
  const plays = new Map<string, number>()
  let from = '9999', to = ''
  for (const row of files.flat()) {
    const artist = row.master_metadata_album_artist_name ?? row.artistName
    const at = row.ts ?? row.endTime
    if (!artist || !at || (row.ms_played ?? row.msPlayed ?? 0) < MIN_MS) continue
    const key = `${at}|${artist}|${row.master_metadata_track_name ?? row.trackName}`
    if (seen.has(key)) continue // the same file picked twice
    seen.add(key)
    plays.set(artist, (plays.get(artist) ?? 0) + 1)
    if (at < from) from = at
    if (at > to) to = at
  }
  return { plays: [...plays].sort((a, b) => b[1] - a[1]), from: from.slice(0, 10), to: to.slice(0, 10) }
}

const wanted = (name: string) => /(Streaming_History_Audio|StreamingHistory|endsong).*\.json$/i.test(name)

export async function readHistory(files: File[]): Promise<History> {
  const texts: string[] = []
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const data = new Uint8Array(await f.arrayBuffer())
      const out = await new Promise<Record<string, Uint8Array>>((ok, no) =>
        unzip(data, { filter: (x) => wanted(x.name) }, (e, r) => (e ? no(e) : ok(r))),
      )
      texts.push(...Object.values(out).map((u) => new TextDecoder().decode(u)))
    } else texts.push(await f.text())
  }
  const rows = texts.map((t) => JSON.parse(t)).filter(Array.isArray) as Row[][]
  const history = countPlays(rows)
  if (!history.plays.length) throw new Error('No plays found')
  return history
}
