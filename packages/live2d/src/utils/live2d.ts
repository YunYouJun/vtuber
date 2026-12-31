import type { Cubism4InternalModel } from '@jannchie/pixi-live2d-display/cubism4'
import type { Landmarks, MotionClip } from '../../../vtuber/src/motion'
import { Live2DModel } from '@jannchie/pixi-live2d-display/cubism4'
import * as Kalidokit from 'kalidokit'
import * as PIXI from 'pixi.js'
import { getVideoElement } from './helper'

const { clamp } = Kalidokit.Utils
const lerp = (a: number, b: number, weight: number) => a + (b - a) * weight

// Url to Live2D
const modelUrl = 'https://cdn.jsdelivr.net/npm/@yunyoujun/live2d@1.0.0/小云.model3.json'

function createRig(currentModel: Live2DModel<Cubism4InternalModel>) {
  let face: Kalidokit.TFace | undefined

  function rigFace() {
    if (!face || !currentModel.internalModel)
      return
    const result = face
    const lerpAmount = 0.5
    const coreModel = currentModel.internalModel.coreModel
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
  }

  function applyFace(points: Landmarks['faceLandmarks'], size?: MotionClip) {
    if (!currentModel || !points)
      return
    face = Kalidokit.Face.solve(points, {
      runtime: 'mediapipe',
      ...size
        ? {
            imageSize: { width: size.width, height: size.height },
          }
        : {
            video: getVideoElement(),
          },
    })
  }

  return { rigFace, applyFace }
}

export async function main() {
  // create pixi application
  const view = document.querySelector<HTMLCanvasElement>('#live2d')
  if (!view)
    throw new Error('Live2D 画布不可用')
  const app = new PIXI.Application()
  await app.init({
    canvas: view,
    preference: 'webgl',
    autoStart: true,
    // Cubism clears transparent pixels to white RGB, so composite straight alpha.
    premultipliedAlpha: false,
    backgroundAlpha: 0,
    backgroundColor: 0x000000,
    resizeTo: window,
  })

  let currentModel: Live2DModel<Cubism4InternalModel>
  try {
    currentModel = await Live2DModel.from(modelUrl, {
      ticker: app.ticker,
      autoHitTest: false,
      autoFocus: false,
    }) as Live2DModel<Cubism4InternalModel>
  }
  catch (error) {
    app.destroy()
    throw error
  }
  const model = currentModel
  const internal = model.internalModel
  if (!internal) {
    model.destroy()
    app.destroy()
    throw new Error('Live2D 模型尚未就绪')
  }
  // Cubism binds WebGL textures directly, so Pixi cannot track their last use.
  for (const texture of model.textures)
    texture.source.autoGarbageCollect = false
  const { rigFace, applyFace } = createRig(model)
  internal.eyeBlinkEnabled = false
  internal.on('afterMotionUpdate', rigFace)
  function reset() {
    const scale = Math.min(window.innerHeight / 1780, window.innerWidth / 1080)
    model.scale.set(scale)
    model.position.set(window.innerWidth / 2, window.innerHeight * 0.54 + scale * 990)
  }
  reset()
  window.addEventListener('resize', reset)
  currentModel.eventMode = 'static'
  currentModel.anchor.set(0.5, 0.5)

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
  currentModel.on('pointerupoutside', () => {
    dragging = false
  })
  currentModel.on('globalpointermove', (e) => {
    if (dragging)
      currentModel.position.set(e.global.x - offset.x, e.global.y - offset.y)
  })

  // Add mousewheel events to scale model
  function scaleBy(factor: number) {
    const ratio = clamp(model.scale.x * factor, 0.05, 5) / model.scale.x
    model.position.set(
      window.innerWidth / 2 + (model.x - window.innerWidth / 2) * ratio,
      window.innerHeight / 2 + (model.y - window.innerHeight / 2) * ratio,
    )
    model.scale.set(model.scale.x * ratio)
  }
  function zoom(e: WheelEvent) {
    e.preventDefault()
    scaleBy(Math.exp(-e.deltaY * 0.001))
  }
  view.addEventListener('wheel', zoom)
  app.stage.addChild(model)
  return {
    applyFace,
    view(direction: number) {
      if (!direction)
        reset()
      else
        scaleBy(1.22 ** direction)
    },
    destroy() {
      window.removeEventListener('resize', reset)
      view.removeEventListener('wheel', zoom)
      internal.off('afterMotionUpdate', rigFace)
      // Detach the model while its ticker still exists.
      app.stage.removeChild(model)
      model.destroy({ children: true, texture: true, textureSource: true })
      app.destroy()
    },
  }
}
