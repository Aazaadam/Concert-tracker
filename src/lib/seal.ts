// Locks the private lists so they can sit on a public website. Each device makes its own key pair:
// the public half (its "code") may be shared, the private half never leaves the device.

const EC = { name: 'ECDH', namedCurve: 'P-256' }
export interface Sealed { v: 1; iv: string; data: string; keys: Record<string, { from: string; iv: string; key: string }> }

type Bytes = Uint8Array<ArrayBuffer>
const b64 = (b: ArrayBuffer | Bytes) => {
  let s = ''
  for (const x of new Uint8Array(b)) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const bytes = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const piped = (b: Bytes, by: CompressionStream | DecompressionStream) =>
  new Response(new Blob([b]).stream().pipeThrough(by)).arrayBuffer()

export const makeKeys = () => crypto.subtle.generateKey(EC, false, ['deriveKey']) as Promise<CryptoKeyPair>
export const codeOf = async (publicKey: CryptoKey) => b64(await crypto.subtle.exportKey('raw', publicKey))
const readCode = (code: string) => crypto.subtle.importKey('raw', bytes(code), EC, true, [])
const shared = (mine: CryptoKey, theirs: CryptoKey) =>
  crypto.subtle.deriveKey({ name: 'ECDH', public: theirs }, mine, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

export async function seal(value: unknown, codes: string[]): Promise<Sealed> {
  const raw = crypto.getRandomValues(new Uint8Array(32))
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const packed = await piped(new TextEncoder().encode(JSON.stringify(value)), new CompressionStream('gzip'))
  const keys: Sealed['keys'] = {}
  for (const code of codes) {
    const once = await makeKeys()
    const at = crypto.getRandomValues(new Uint8Array(12))
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: at }, await shared(once.privateKey, await readCode(code)), raw)
    keys[code] = { from: await codeOf(once.publicKey), iv: b64(at), key: b64(wrapped) }
  }
  return { v: 1, iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, packed)), keys }
}

/** Null when this device has not been added yet. */
export async function unseal(box: Sealed, pair: CryptoKeyPair): Promise<unknown> {
  const slot = box.keys[await codeOf(pair.publicKey)]
  if (!slot) return null
  const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(slot.iv) }, await shared(pair.privateKey, await readCode(slot.from)), bytes(slot.key))
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  const packed = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.data))
  return JSON.parse(new TextDecoder().decode(await piped(new Uint8Array(packed), new DecompressionStream('gzip'))))
}
