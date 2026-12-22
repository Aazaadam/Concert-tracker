/**
 * Spotify shares no lifetime play counts, so this estimates them: a song scores more the higher it sits
 * in a year's top songs, and each month's most played artists add more, so the order sharpens over time. Follows alone score nothing.
 */
export function rankListening({ years, months, followed }) {
  const all = new Map()
  const get = (name) => {
    if (!all.has(name)) all.set(name, { name, points: 0, years: [], followed: false })
    return all.get(name)
  }
  for (const [year, songs] of Object.entries(years))
    songs.forEach((names, i) =>
      names.forEach((n, k) => {
        const a = get(n)
        a.points += (100 - i) * (k ? 0.5 : 1) // guests count half
        if (!a.years.includes(+year)) a.years.push(+year)
      }),
    )
  for (const names of Object.values(months))
    names.forEach((n, i) => (get(n).points += Math.max(100 - i * 4, 10)))
  followed.forEach((n) => (get(n).followed = true))
  return [...all.values()]
    .map((a) => ({ ...a, points: Math.round(a.points), years: a.years.sort((x, y) => y - x) }))
    .sort((a, b) => b.points - a.points || +b.followed - +a.followed || a.name.localeCompare(b.name))
}
