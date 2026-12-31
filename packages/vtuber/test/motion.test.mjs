import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This package uses the built-in runner without a Vitest dependency.
import { it } from 'node:test'
import { fromHolistic, parseMotion, playMotion } from '../src/motion.ts'

const pose = Array.from({ length: 33 }, (_, x) => ({ x, y: 0, z: 1, visibility: 0.9 }))
const face = Array.from({ length: 478 }, () => ({ x: 1, y: 0, z: 0 }))
const header = { format: 'vtuber/landmarks@1', width: 640, height: 480 }
const frame = { timeMs: 0, faceLandmarks: face }

it('flattens Tasks results, isolates mutations and preserves the v1 file layout', () => {
  const results = {
    poseLandmarks: [pose],
    poseWorldLandmarks: [pose],
    faceLandmarks: [face, face],
    leftHandLandmarks: [pose.slice(0, 21)],
    rightHandLandmarks: [],
    image: 'private',
  }
  const points = fromHolistic(results)
  const json = JSON.stringify({ ...header, frames: [{ timeMs: 0, ...points }] })
  points.poseLandmarks[0].x = -1
  assert.equal(pose[0].x, 0)
  assert.ok(!json.includes('private'))
  const stored = parseMotion(json).frames[0]
  assert.deepEqual(stored.poseWorldLandmarks, pose)
  assert.deepEqual(stored.faceLandmarks, face)
  assert.equal(stored.leftHandLandmarks.length, 21)
  assert.equal(stored.rightHandLandmarks, undefined)
  assert.equal(fromHolistic({ ...results, poseWorldLandmarks: [] }).poseLandmarks, undefined)
})

it('reject incompatible formats, bad times and malformed landmark data', () => {
  for (const frames of [[], [frame, frame], [{ ...frame, timeMs: -1 }], [{ timeMs: 0 }], [{ ...frame, poseLandmarks: pose }], [{ ...frame, faceLandmarks: pose }], [{ ...frame, faceLandmarks: [null, ...face.slice(1)] }]])
    assert.throws(() => parseMotion(JSON.stringify({ ...header, frames })))
  assert.throws(() => parseMotion(JSON.stringify({ ...header, format: 'unknown', frames: [frame] })))
})

it('playback follows timestamps, skips late frames, isolates mutations and can stop', (t) => {
  t.mock.method(performance, 'now', () => 0)
  let tick
  globalThis.requestAnimationFrame = fn => (tick = fn)
  globalThis.cancelAnimationFrame = () => {
    tick = undefined
  }
  t.after(() => {
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
  })
  const clip = parseMotion(JSON.stringify({ ...header, frames: [0, 20, 80].map(timeMs => ({ ...frame, timeMs })) }))
  let count = 0
  let ended = false
  const stop = playMotion(clip, (points) => {
    count++
    points.faceLandmarks[0].x = 10
  }, () => { ended = true })
  tick(0)
  tick(12)
  assert.equal(count, 1)
  tick(90)
  assert.equal(count, 2)
  assert.equal(ended, true)
  assert.equal(clip.frames[0].faceLandmarks[0].x, 1)
  stop()
  assert.equal(tick, undefined)
})
