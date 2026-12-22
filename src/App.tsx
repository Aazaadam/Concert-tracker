import { useEffect, useMemo, useState } from 'react'
import { artists as allArtists, cities, shows as allShows } from './lib/sample'
import { rankShows } from './lib/rank'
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

export function App() {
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
  const artists = useMemo(() => allArtists.filter((a) => fromSources(a, on)), [on])
  const every = useMemo(() => rankShows(allShows, artists, new Set(), city), [artists, city])
  const shows = useMemo(() => rankShows(allShows, artists, new Set(muted), city), [artists, muted, city])
  // Saved shows stay put even if their artist is later muted or a source is switched off.
  const keep = useMemo(() => rankShows(allShows, allArtists, new Set(), city), [city])

  const open = shows.find((s) => s.id === openId) ?? keep.find((s) => s.id === openId)
  const save = (id: string) => setSaved((l) => flip(l, id))
  const actions = { saved, onSave: save, onOpen: setOpenId }
  const view = connected ? tab : 'spotify'

  return (
    <>
      <header>
        <a className="name" href="#shows">Concert tracker</a>
        {connected && (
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
        {view === 'shows' && <Shows {...{ shows, cities, radius, setRadius, setCity }} city={city} {...actions} />}
        {view === 'artists' && <Artists artists={artists} shows={every} muted={muted} onMute={(id) => setMuted((l) => flip(l, id))} onOpen={setOpenId} />}
        {view === 'saved' && <Saved shows={keep} city={city} {...actions} />}
        {view === 'spotify' && <Spotify {...{ connected, setConnected, on, artists: allArtists }} toggle={(s) => setOn((l) => flip(l, s))} />}
      </main>
      <footer>Preview: apart from the real events from your list, artists, shows and prices are invented, and ticket links open the venue’s website.</footer>
      {open && (
        <ShowDialog
          show={open}
          others={shows.filter((s) => s.id !== open.id && s.artistIds.includes(open.artists[0].id))}
          saved={saved.includes(open.id)}
          onSave={() => save(open.id)}
          onOpen={setOpenId}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  )
}
