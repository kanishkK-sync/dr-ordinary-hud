import assert from 'node:assert/strict'
import test from 'node:test'
import { startSession } from '../src/tracking/session.ts'

test('cancelling permission releases late streams without starting prediction', async t => {
  let count = 0
  const stream = { getTracks: () => [{ stop: () => count++ }] }
  const media = Promise.withResolvers<typeof stream>()
  Object.assign(globalThis, { window: { isSecureContext: true }, cancelAnimationFrame: () => {} })
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => media.promise } })
  t.after(() => {
    Reflect.deleteProperty(navigator, 'mediaDevices')
    Reflect.deleteProperty(globalThis, 'window')
    Reflect.deleteProperty(globalThis, 'cancelAnimationFrame')
  })
  const stop = startSession({} as HTMLVideoElement, {
    loading: () => assert.fail(), failure: () => assert.fail(), update: () => assert.fail(),
  })
  stop()
  media.resolve(stream)
  await media.promise
  stop()
  assert.equal(count, 1)
})
