import * as PIXI from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'
import type { Cubism4InternalModel } from 'pixi-live2d-display/cubism4'
import * as Kalidokit from 'kalidokit'
import type { Results } from '@mediapipe/face_mesh'
import type { Landmarks, MotionClip } from '../../../vtuber/src/motion'
import { drawResults } from './mediapipe'
import { getVideoElement } from './helper'

Live2DModel.registerTicker(PIXI.Ticker)

const { clamp } = Kalidokit.Utils
const lerp = (a: number, b: number, weight: number) => a + (b - a) * weight

// Url to Live2D
const modelUrl = 'https://cdn.jsdelivr.net/npm/@yunyoujun/live2d@1.0.0/小云.model3.json'

let currentModel: Live2DModel<Cubism4InternalModel>

// update live2d model internal state
function rigFace(result: Kalidokit.TFace, lerpAmount = 0.7) {
  if (!currentModel || !result)
    return
  const coreModel = currentModel.internalModel.coreModel

  currentModel.internalModel.motionManager.update = () => {
    // disable default blink animation
    currentModel.internalModel.eyeBlink = undefined

    coreModel.setParameterValueById(
      'ParamEyeBallX',
      lerp(result.pupil.x, coreModel.getParameterValueById('ParamEyeBallX'), lerpAmount),
    )
    coreModel.setParameterValueById(
      'ParamEyeBallY',
      lerp(result.pupil.y, coreModel.getParameterValueById('ParamEyeBallY'), lerpAmount),
    )

    // X and Y axis rotations are swapped for Live2D parameters
    // because it is a 2D system and KalidoKit is a 3D system
    coreModel.setParameterValueById(
      'ParamAngleX',
      lerp(result.head.degrees.y, coreModel.getParameterValueById('ParamAngleX'), lerpAmount),
    )
    coreModel.setParameterValueById(
      'ParamAngleY',
      lerp(result.head.degrees.x, coreModel.getParameterValueById('ParamAngleY'), lerpAmount),
    )
    coreModel.setParameterValueById(
      'ParamAngleZ',
      lerp(result.head.degrees.z, coreModel.getParameterValueById('ParamAngleZ'), lerpAmount),
    )

    // update body params for models without head/body param sync
    const dampener = 0.3
    coreModel.setParameterValueById(
      'ParamBodyAngleX',
      lerp(result.head.degrees.y * dampener, coreModel.getParameterValueById('ParamBodyAngleX'), lerpAmount),
    )
    coreModel.setParameterValueById(
      'ParamBodyAngleY',
      lerp(result.head.degrees.x * dampener, coreModel.getParameterValueById('ParamBodyAngleY'), lerpAmount),
    )
    coreModel.setParameterValueById(
      'ParamBodyAngleZ',
      lerp(result.head.degrees.z * dampener, coreModel.getParameterValueById('ParamBodyAngleZ'), lerpAmount),
    )

    // Simple example without winking.
    // Interpolate based on old blendshape, then stabilize blink with `Kalidokit` helper function.
    const stabilizedEyes = Kalidokit.Face.stabilizeBlink(
      {
        l: lerp(result.eye.l, coreModel.getParameterValueById('ParamEyeLOpen'), 0.7),
        r: lerp(result.eye.r, coreModel.getParameterValueById('ParamEyeROpen'), 0.7),
      },
      result.head.y,
    )
    // eye blink
    coreModel.setParameterValueById('ParamEyeLOpen', stabilizedEyes.l)
    coreModel.setParameterValueById('ParamEyeROpen', stabilizedEyes.r)

    // mouth
    coreModel.setParameterValueById(
      'ParamMouthOpenY',
      lerp(result.mouth.y, coreModel.getParameterValueById('ParamMouthOpenY'), 0.3),
    )
    // Adding 0.3 to ParamMouthForm to make default more of a "smile"
    coreModel.setParameterValueById(
      'ParamMouthForm',
      0.3 + lerp(result.mouth.x, coreModel.getParameterValueById('ParamMouthForm'), 0.3),
    )
    return true
  }
}

export function applyFace(points: Landmarks['faceLandmarks'], size?: MotionClip) {
  if (!currentModel || !points)
    return
  const face = Kalidokit.Face.solve(points, {
    runtime: 'mediapipe',
    ...size ? { imageSize: { width: size.width, height: size.height } } : { video: getVideoElement() },
  })
  if (face)
    rigFace(face, 0.5)
}

function onResults(results: Results) {
  drawResults(results.multiFaceLandmarks[0])
  applyFace(results.multiFaceLandmarks[0])
}

// start camera using mediapipe camera utils
export async function startCamera() {
  // create media pipe facemesh instance
  const facemesh = new window.FaceMesh({
    locateFile: (file) => {
      return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/${file}`
    },
  })

  // set facemesh config
  facemesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })

  // pass facemesh callback function
  facemesh.onResults(onResults)

  const videoElement = getVideoElement()

  const camera = new window.Camera(videoElement, {
    onFrame: async () => {
      await facemesh.send({ image: videoElement })
    },
    width: 640,
    height: 480,
  })
  await camera.start()
  return async () => {
    await camera.stop()
    await facemesh.close()
  }
}

export async function main() {
  // create pixi application
  const view = document.querySelector<HTMLCanvasElement>('#live2d')
  if (!view)
    throw new Error('Live2D 画布不可用')
  const app = new PIXI.Application({
    view,
    autoStart: true,
    backgroundAlpha: 0,
    backgroundColor: 0xFFFFFF,
    resizeTo: window,
  })

  // load live2d model
  currentModel = await Live2DModel.from(modelUrl, { autoInteract: false }) as Live2DModel<Cubism4InternalModel>
  currentModel.scale.set(Math.min(0.4, window.innerHeight / 2300, window.innerWidth / 1600))
  currentModel.eventMode = 'static'
  currentModel.anchor.set(0.5, 0.5)
  currentModel.position.set(window.innerWidth * 0.5, window.innerHeight * 0.9)

  const offset = new PIXI.Point()
  let dragging = false
  currentModel.on('pointerdown', (e) => {
    offset.x = e.global.x - currentModel.position.x
    offset.y = e.global.y - currentModel.position.y
    dragging = true
  })
  currentModel.on('pointerup', () => {
    dragging = false
  })
  currentModel.on('pointermove', (e) => {
    if (dragging)
      currentModel.position.set(e.global.x - offset.x, e.global.y - offset.y)
  })

  // Add mousewheel events to scale model
  view.addEventListener('wheel', (e) => {
    e.preventDefault()
    currentModel.scale.set(clamp(currentModel.scale.x + e.deltaY * -0.001, 0.05, 10))
  })

  // add live2d model to stage
  app.stage.addChild(currentModel)
}
