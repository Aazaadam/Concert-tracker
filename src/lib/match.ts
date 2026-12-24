// Finds which of the user's artists are named in an event title.

export const norm = (s: string) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Words around an artist's name that do not make it a different act. */
const FILLER = new Set(
  'live try out concert in at the show tour band trio quartet album release solo dj set all night long presents support with and de het op met uk us nl eu iran official world european extra sold uitverkocht'.split(' '),
)
/** Shows about an artist rather than by them. */
const NOT_THEM = /\b(tribute|cover(s|band)?|candlelight|music of|muziek van|songs of|performed by|played by|plays|speelt|sings|zingt|best of|story|experience|ode|homage|hommage|celebrat\w*|a night of|vs|inspired|legacy|project|affair|hits|\d+ years of|by)\b/i

/** Acts that can no longer play, so a listing with their name is a cover night. */
const GONE = new Set(['dire straits', 'abba', 'pink floyd', 'george harrison', 'otis redding', 'sam cooke', 'james carr', 'farhad mehrad', 'fereidoon foroughi', 'faramarz aslani', 'habib', 'ozzy osbourne', 'robert miles', 'naser abdollahi', 'ryuichi sakamoto'])

export function matchArtists(title: string, byName: Map<string, string>, city = ''): string[] {
  const hits = new Set<string>()
  if (NOT_THEM.test(title)) return []
  // "&" and "and" may join two acts or sit inside one name, so whole pieces are tried first.
  const words = norm(title).split(' ')
  title.split(/\s*(?:[,+|/:•·()[\]–—]|\s-\s|\bw\/|\bft\.?|\bfeat\.?|\bx\b|\bsupport\b|\binvites\b|\bpresents\b)\s*/i).forEach((piece, i) => {
    if (i && /\btour\b/i.test(piece)) return // "John Legend - Muse Tour"
    // Very short names are too often ordinary words, so they must open the title.
    if (!add(piece, i ? 4 : 2)) piece.split(/\s*&\s*|\sand\s|\sen\s/i).forEach((p) => add(p, 4))
  })
  return [...hits]

  function add(text: string, minLength: number): boolean {
    const full = norm(text)
    const cityWords = norm(city).split(' ')
    const core = full.split(' ').filter((w) => !FILLER.has(w) && !cityWords.includes(w) && !/^(19|20)\d\d$/.test(w)).join(' ')
    for (const t of new Set([full, core])) {
      const id = t.length >= minLength ? byName.get(t) : undefined
      if (GONE.has(t)) return true
      // "Totoly presents Toto": a pun on the name means a cover act.
      if (id && t.length > 3 && words.some((w) => w !== t && w !== `${t}s` && w.startsWith(t))) return true
      if (id) {
        hits.add(id)
        return true
      }
    }
    return false
  }
}

/** Artists named anywhere in a line-up text. Short names are skipped, as they are often ordinary words. */
export function matchLineup(lineup: string, byName: Map<string, string>): string[] {
  const text = ` ${norm(lineup)} `
  return [...byName].filter(([name]) => name.length > 5 && !GONE.has(name) && text.includes(` ${name} `)).map(([, id]) => id)
}
