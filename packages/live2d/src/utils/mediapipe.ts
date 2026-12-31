import type { Landmarks } from '../../../vtuber/src/motion'
import { visionWasm } from '../../../shared/src/vision'
import { getVideoElement } from './helper'

export async function startCamera(apply: (points: Landmarks['faceLandmarks']) => void, onError: (error: unknown) => void) {
  const video = getVideoElement()
  const canvas = document.querySelector<HTMLCanvasElement>('canvas.guides')
  const ctx = canvas?.getContext('2d')
  const { FaceLandmarker, DrawingUtils } = await import('@mediapipe/tasks-vision')
  const detector = await FaceLandmarker.createFromOptions(visionWasm, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    },
    runningMode: 'VIDEO',
  })
  const draw = ctx && new DrawingUtils(ctx)
  let stream: MediaStream | undefined
  let id = 0
  let previous = -1
  function stop() {
    cancelAnimationFrame(id)
    stream?.getTracks().forEach(track => track.stop())
    video.srcObject = null
    detector.close()
    draw?.close()
    if (canvas)
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
  }

  function tick() {
    try {
      if (video.readyState >= 2 && video.currentTime > previous) {
        previous = video.currentTime
        const points = detector.detectForVideo(video, previous * 1000).faceLandmarks[0]
        if (canvas && ctx && draw) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          if (points)
            draw.drawConnectors(points, FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: '#C0C0C070', lineWidth: 1 })
        }
        apply(points)
      }
      id = requestAnimationFrame(tick)
    }
    catch (error) {
      stop()
      onError(error)
    }
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
    video.srcObject = stream
    await video.play()
    if (canvas) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
    }
    id = requestAnimationFrame(tick)
    return stop
  }
  catch (error) {
    stop()
    throw error
  }
}
