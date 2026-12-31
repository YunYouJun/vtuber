import type { WasmFileset } from '@mediapipe/tasks-vision'

export async function useHolistic(wasm?: WasmFileset) {
  const { FilesetResolver, HolisticLandmarker } = await import('@mediapipe/tasks-vision')
  return HolisticLandmarker.createFromOptions(wasm ?? await FilesetResolver.forVisionTasks(), {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/1/holistic_landmarker.task',
    },
    runningMode: 'VIDEO',
  })
}
