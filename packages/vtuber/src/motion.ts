export interface Point {
  x: number
  y: number
  z: number
  visibility?: number
}

const counts = {
  faceLandmarks: [468, 478],
  poseLandmarks: [33],
  poseWorldLandmarks: [33],
  leftHandLandmarks: [21],
  rightHandLandmarks: [21],
}

type Channel = keyof typeof counts
const channels = Object.keys(counts) as Channel[]
export type Landmarks = Partial<Record<Channel, Point[]>>
export interface MotionClip {
  format: 'vtuber/landmarks@1'
  width: number
  height: number
  frames: (Landmarks & { timeMs: number })[]
}

// Tasks groups each channel by person. Keep the v1 single-person clip layout.
export function fromHolistic(results: Record<Channel, Point[][]>): Landmarks {
  const frame: Landmarks = {}
  for (const key of channels) {
    const points = results[key][0]
    if (points?.length)
      frame[key] = points
  }
  if (!frame.poseLandmarks || !frame.poseWorldLandmarks) {
    delete frame.poseLandmarks
    delete frame.poseWorldLandmarks
  }
  return snapshot(frame)
}

// Copy only numeric landmarks before solvers modify them in place.
export function snapshot(results: Landmarks): Landmarks {
  const frame: Landmarks = {}
  for (const key of channels) {
    const points = results[key]
    if (points?.length)
      frame[key] = points.map(({ x, y, z, visibility }) => ({ x, y, z, visibility }))
  }
  return frame
}

export function parseMotion(json: string): MotionClip {
  const clip = JSON.parse(json)
  if (clip?.format !== 'vtuber/landmarks@1' || !Array.isArray(clip.frames)
    || ![clip.width, clip.height].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new Error('动作文件格式或尺寸错误')
  }

  let previous = -1
  let detected = false
  for (const frame of clip.frames) {
    if (!Number.isFinite(frame?.timeMs) || frame.timeMs < 0 || frame.timeMs <= previous)
      throw new Error('动作时间戳必须非负且递增')
    previous = frame.timeMs
    for (const key of channels) {
      const points = frame[key]
      if (points === undefined)
        continue
      if (!Array.isArray(points) || !counts[key].includes(points.length)
        || !points.every(p => p && [p.x, p.y, p.z].every(Number.isFinite)
          && (p.visibility === undefined || Number.isFinite(p.visibility)))) {
        throw new Error(`无效关键点 ${key}`)
      }
      detected = true
    }
    if (!!frame.poseLandmarks !== !!frame.poseWorldLandmarks)
      throw new Error('身体动作需要同时提供图像和世界坐标')
  }
  if (!detected)
    throw new Error('没有可用的动作关键点')
  return clip
}

export function playMotion(clip: MotionClip, apply: (frame: Landmarks) => void, done: () => void) {
  const start = performance.now()
  let index = 0
  let id = requestAnimationFrame(tick)
  function tick(now: number) {
    const elapsed = now - start
    // Skip stale frames after a slow render or a background tab.
    if (clip.frames[index].timeMs <= elapsed) {
      while (clip.frames[index + 1]?.timeMs <= elapsed)
        index++
      apply(snapshot(clip.frames[index++]))
    }
    if (index === clip.frames.length)
      done()
    else
      id = requestAnimationFrame(tick)
  }
  return () => cancelAnimationFrame(id)
}
