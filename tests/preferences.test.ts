import test from 'node:test'
import assert from 'node:assert/strict'
import { readPreferences } from '../src/preferences.ts'

test('bad storage falls back to system motion preference', () => {
  assert.equal(readPreferences('{wrong', true).motion, false)
  assert.equal(readPreferences(null, false).motion, true)
})
test('only bounded and typed fields are restored', () => {
  const value = JSON.stringify({ size: 500, mirror: 'no', sparks: false, light: true, camera: true })
  assert.deepEqual(readPreferences(value, false),
    { size: 100, mirror: true, sparks: false, light: true, motion: true })
})
