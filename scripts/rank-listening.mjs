// Turns ordered lists read from Spotify into public/my-spotify.json (private, git-ignored).
// Usage: node scripts/rank-listening.mjs lists.json
// lists.json: { readOn, years: { "2026": [[artist, ...] per song, best first] }, months: { "2026-12": [artist] }, followed: [artist] }
import { readFile, writeFile } from 'node:fs/promises'
import { rankListening } from './listening.mjs'

const lists = JSON.parse(await readFile(process.argv[2], 'utf8'))
const artists = rankListening(lists)
await writeFile(new URL('../public/my-spotify.json', import.meta.url), JSON.stringify({ readOn: lists.readOn, lists, artists }))
console.log(`${artists.length} artists`)
