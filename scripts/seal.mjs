// Locks public/events.json and public/my-spotify.json into public/sealed.json for the devices in devices.json.
import { readFile, writeFile } from 'node:fs/promises'
import { seal } from '../src/lib/seal.ts'

const read = async (f) => JSON.parse(await readFile(new URL(`../${f}`, import.meta.url), 'utf8'))
const devices = await read('devices.json')
if (!devices.length) throw new Error('devices.json is empty: add a device code first')
const [listings, spotify] = await Promise.all([read('public/events.json'), read('public/my-spotify.json')])
const box = JSON.stringify(await seal({ ...listings, spotify }, devices.map((d) => d.code)))
await writeFile(new URL('../public/sealed.json', import.meta.url), box)
console.log(`Locked ${listings.events.length} shows and ${spotify.artists.length} artists for ${devices.map((d) => d.name).join(', ')} (${Math.round(box.length / 1024)} kB)`)
