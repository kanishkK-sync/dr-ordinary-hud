import test from 'node:test'
import assert from 'node:assert/strict'
import { describeHand, observe, project } from '../src/tracking/gestures.ts'

function landmarks(x: number, fist: boolean, size = 0.1) {
  const points = Array.from({ length: 21 }, () => ({ x, y: 0.6 }))
  for (const i of [5, 9, 13, 17]) {
    const dx = size * (i - 11) / 16
    for (let j = 0; j <= 3; j++) {
      points[i + j] = { x: x + dx, y: 0.6 - size * (j === 3 && fist ? 0.75 : 1 + j / 3) }
    }
  }
  return points
}

test('fists and open palms scale with distance', () => {
  for (const scale of [0.035, 0.1, 0.21]) {
    for (const fist of [true, false]) assert.equal(describeHand(landmarks(0.3, fist, scale), 1)?.fist, fist)
  }
})
test('bad observations drop instead of moving the shield to an invalid location', () => {
  assert.deepEqual(observe([[], landmarks(NaN, true)], 1, true), { hands: [], burst: false })
})
test('only close fists burst and the release threshold prevents jitter', () => {
  const left = landmarks(0.4, true)
  assert.equal(observe([left, landmarks(0.5, false)], 1, false).burst, false)
  assert.equal(observe([left, landmarks(0.5, true)], 1, false).burst, true)
  assert.equal(observe([left, landmarks(0.58, true)], 1, false).burst, false)
  assert.equal(observe([left, landmarks(0.58, true)], 1, true).burst, true)
  assert.equal(observe([left, landmarks(0.7, true)], 1, true).burst, false)
  assert.equal(observe([left], 1, true).burst, false)
})
test('mirroring and object-fit cover agree in both orientations', () => {
  const palm = { x: 0.625, y: 0.375, fist: false, span: 0.1 }
  assert.equal(project(palm, 2, 400, 800, false).x, 400)
  assert.equal(project(palm, 2, 400, 800, true).x, 0)
  assert.equal(project(palm, 1, 800, 400, true).y, 100)
})
