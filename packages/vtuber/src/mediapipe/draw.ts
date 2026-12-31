import type { HolisticLandmarkerResult } from '@mediapipe/tasks-vision'
import { DrawingUtils, HolisticLandmarker } from '@mediapipe/tasks-vision'

export function drawResults(canvas: HTMLCanvasElement, video: HTMLVideoElement, results: HolisticLandmarkerResult) {
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
  }
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const draw = new DrawingUtils(ctx)
  for (const pose of results.poseLandmarks)
    draw.drawConnectors(pose, HolisticLandmarker.POSE_CONNECTIONS, { color: '#00d9e7', lineWidth: 3 })
  for (const face of results.faceLandmarks) {
    draw.drawConnectors(face, HolisticLandmarker.FACE_LANDMARKS_CONTOURS, { color: '#fff', lineWidth: 1 })
    if (face.length === 478)
      draw.drawLandmarks([face[468], face[473]], { color: '#ffe603', radius: 2 })
  }
  for (const hand of [...results.leftHandLandmarks, ...results.rightHandLandmarks]) {
    draw.drawConnectors(hand, HolisticLandmarker.HAND_CONNECTIONS, { color: '#ff8a00', lineWidth: 2 })
    draw.drawLandmarks(hand, { color: '#fff', radius: 2 })
  }
  draw.close()
}
