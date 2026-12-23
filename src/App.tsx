import { useEffect, useMemo, useState } from 'react'
import { artists as allArtists, cities, shows as allShows } from './lib/sample'
import { buildArtists, buildShows, loadLive, type Live } from './lib/live'
import type { History } from './lib/history'
import { dayMonth } from './lib/format'
import { Offline, Setup } from './views/Setup'
import { Listening } from './views/Listening'
import { rankShows } from './lib/rank'
import { loadNewest } from './lib/newest'
import { useStored } from './lib/useStored'
import { ShowDialog } from './components/ShowDialog'
import { Shows } from './views/Shows'
import { Artists } from './views/Artists'
import { Saved } from './views/Saved'
import { fromSources, Spotify, type Source } from './views/Spotify'

const tabs = [['shows', 'Shows'], ['artists', 'Artists'], ['saved', 'Saved'], ['spotify', 'Spotify']] as const
type Tab = (typeof tabs)[number][0]
const readTab = (): Tab => tabs.find(([t]) => `#${t}` === location.hash)?.[0] ?? 'shows'
const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/** Waits for the real listings, so invented samples never flash up first. */
export function App() {
  const [live, setLive] = useState<Awaited<ReturnType<typeof loadLive>> | undefined>()
  useEffect(() => { loadLive().then(setLive) }, [])
  // A Home Screen app can stay open for days: look for a newer version, and reload for new shows after half a day.
  useEffect(() => {
    loadNewest()
    if (!matchMedia('(display-mode: standalone)').matches) return
    const since = Date.now()
    const back = () => {
      if (document.hidden || !navigator.onLine) return
      if (Date.now() - since > 12 * 36e5) location.reload()
      else loadNewest()
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  if (live === 'offline') return <Offline />
  if (live && 'code' in live) return <Setup code={live.code} />
  return live === undefined ? null : <Main live={live} />
}

function Main({ live }: { live: Live | null }) {
  const [history, setHistory] = useStored<History | null>('history', null)
  const [tab, setTab] = useState(readTab)
  const [openId, setOpenId] = useState<string | null>(null)
  const [connected, setConnected] = useStored('connected', true)
  const [on, setOn] = useStored<Source[]>('sources', ['top', 'followed', 'liked', 'history'])
  const [cityName, setCity] = useStored('home', 'Nijmegen')
  const [radius, setRadius] = useStored('radius', 100)
  const [saved, setSaved] = useStored<string[]>('saved', [])
  const [muted, setMuted] = useStored<string[]>('muted', [])

  useEffect(() => {
    const go = () => { setTab(readTab()); setOpenId(null); scrollTo(0, 0) }
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [])

  const city = cities.find((c) => c.name === cityName) ?? cities[0]
  const known = useMemo(() => (live ? buildArtists(live.spotify, history) : allArtists), [live, history])
  const listed = useMemo(() => (live ? buildShows(live.events, known).filter((s) => s.start > new Date()) : allShows), [live, known])
  const artists = useMemo(() => (live ? known : known.filter((a) => fromSources(a, on))), [live, known, on])
  const every = useMemo(() => rankShows(listed, artists, new Set(), city), [listed, artists, city])
  const shows = useMemo(() => rankShows(listed, artists, new Set(muted), city, !!live), [listed, artists, muted, city, live])
  // Saved shows stay put even if their artist is later muted or a source is switched off.
  const keep = useMemo(() => rankShows(listed, known, new Set(), city, !!live), [listed, known, city, live])

  const open = shows.find((s) => s.id === openId) ?? keep.find((s) => s.id === openId)
  const save = (id: string) => setSaved((l) => flip(l, id))
  const actions = { saved, onSave: save, onOpen: setOpenId }
  const signedIn = connected || !!live
  const view = signedIn ? tab : 'spotify'

  return (
    <>
      <header>
        <a className="name" href="#shows">Concert tracker</a>
        {signedIn && (
          <nav aria-label="Main">
            {tabs.map(([t, label]) => (
              <a key={t} href={`#${t}`} aria-current={view === t ? 'page' : undefined}>
                {label}{t === 'saved' && saved.length > 0 && ` (${saved.length})`}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main>
        {view === 'shows' && <Shows live={!!live} {...{ shows, cities, radius, setRadius, setCity }} city={city} {...actions} />}
        {view === 'artists' && <Artists estimated={!!live && !history} artists={artists} shows={every} muted={muted} onMute={(id) => setMuted((l) => flip(l, id))} onOpen={setOpenId} />}
        {view === 'saved' && <Saved shows={keep} {...actions} />}
        {view === 'spotify' && live && <Listening {...{ live, history, setHistory, artists }} />}
        {view === 'spotify' && !live && <Spotify {...{ connected, setConnected, on, artists: allArtists }} toggle={(s) => setOn((l) => flip(l, s))} />}
      </main>
      <footer>
        {live
          ? `Listings from ${[...new Set(live.events.map((e) => e.source ?? 'Evenitto'))].join(', ')} and your own list, checked ${dayMonth(live.fetchedAt)}. Distances are approximate. Check the date with the venue before you travel.`
          : 'Preview: artists, shows and prices are invented, and ticket links open the venue’s website.'}
      </footer>
      {open && (
        <ShowDialog
          show={open}
          others={shows.filter((s) => s.id !== open.id && s.artistIds.includes(open.artists[0]?.id))}
          saved={saved.includes(open.id)}
          onSave={() => save(open.id)}
          onOpen={setOpenId}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  )
}
