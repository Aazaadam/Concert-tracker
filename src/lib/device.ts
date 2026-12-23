import { makeKeys } from './seal'

const open = () => new Promise<IDBDatabase>((done, fail) => {
  const r = indexedDB.open('concert-tracker', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('keys')
  r.onsuccess = () => done(r.result)
  r.onerror = () => fail(r.error)
})
const ask = <T,>(r: IDBRequest<T>) => new Promise<T>((done, fail) => { r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error) })

/** This device's key pair, made on the first visit. The private half can't be read out, even by this page. */
export async function deviceKeys(): Promise<CryptoKeyPair> {
  const db = await open()
  const store = (mode: IDBTransactionMode) => db.transaction('keys', mode).objectStore('keys')
  const old = await ask<CryptoKeyPair | undefined>(store('readonly').get('device'))
  if (old) return old
  const fresh = await makeKeys()
  // add() refuses to overwrite, so two loads at once end up with the same key.
  await ask(store('readwrite').add(fresh, 'device')).catch(() => {})
  navigator.storage?.persist?.().catch(() => {})
  return ask<CryptoKeyPair>(store('readonly').get('device'))
}
