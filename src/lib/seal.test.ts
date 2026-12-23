import { expect, it } from 'vitest'
import { codeOf, makeKeys, seal, unseal } from './seal'

it('opens only on devices that were added', async () => {
  const [phone, laptop, stranger] = await Promise.all([makeKeys(), makeKeys(), makeKeys()])
  const value = { events: [{ title: 'Köln – نوروز' }] }
  const box = await seal(value, [await codeOf(phone.publicKey), await codeOf(laptop.publicKey)])
  expect(await unseal(box, phone)).toEqual(value)
  expect(await unseal(box, laptop)).toEqual(value)
  expect(await unseal(box, stranger)).toBeNull()
  // Copying another device's slot does not help without its private half.
  const forged = { ...box, keys: { [await codeOf(stranger.publicKey)]: Object.values(box.keys)[0] } }
  await expect(unseal(forged, stranger)).rejects.toThrow()
  await expect(phone.privateKey && crypto.subtle.exportKey('jwk', phone.privateKey)).rejects.toThrow()
  expect(JSON.stringify(box)).not.toContain('title')
})
