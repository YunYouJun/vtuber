import type { HolisticLandmarker, WasmFileset } from '@mediapipe/tasks-vision'
import type { VRM } from '@pixiv/three-vrm'
import type { MaybeRef } from 'vue'
import type { ParsedLipTracksData } from './lip/parse'

import type { Landmarks } from './motion'
import { VRMUtils } from '@pixiv/three-vrm'

import { useStorage } from '@vueuse/core'

import consola from 'consola'
import * as THREE from 'three'
import { ref, unref } from 'vue'
import { useHolistic } from './mediapipe'
import { fromHolistic } from './motion'
import { useThree } from './three'
import { animateVRM, useVrm, vowels } from './vrm'

export interface VtuberOptions {
  visionWasm?: WasmFileset
  /**
   * 初始化时使用的 VRM 模型链接
   */
  vrmUrl?: string
  videoRef: MaybeRef<HTMLVideoElement | undefined>
  /**
   * mediapipe 示意画布
   */
  mpCanvasRef: MaybeRef<HTMLCanvasElement | undefined>
  /**
   * THREE.JS 绘制模型画布
   */
  vrmCanvasRef?: MaybeRef<HTMLCanvasElement | undefined>
  /**
   * 调试模式
   */
  debug?: boolean
  /**
   * 显示控制面板
   */
  displayControlPanel?: boolean
  storageKey?: string
}

/**
 * Composition API 形式
 * @param options
 */
export function useVtuber(options: VtuberOptions) {
  const {
    mpCanvasRef,
    videoRef,
    vrmCanvasRef,
    storageKey = 'vtuber',
  } = options
  const loadModelProgress = ref<ProgressEvent<EventTarget>>()

  /* THREE.JS WORLD SETUP */
  let disposed = false
  let currentVrm: VRM

  let scene: THREE.Scene

  function applyMotion(results: Landmarks, imageSize: { width: number, height: number }) {
    animateVRM({
      type: 'kalidokit',
      vrm: currentVrm,
      imageSize,
      results,
    })
  }

  const drawMpResults = useStorage(`${storageKey}-draw-mp-results`, false)

  const three = useThree(vrmCanvasRef)
  // Main Render Loop
  const timer = new THREE.Timer()

  let mixer: THREE.AnimationMixer | undefined

  three.onAnimate(() => {
    timer.update()
    const delta = timer.getDelta()
    if (mixer)
      mixer.update(delta)

    if (currentVrm) {
      // Update model to render physics
      currentVrm.update(delta)
    }
  })

  const vrm = useVrm()
  vrm.onLoad((value) => {
    if (disposed) {
      VRMUtils.deepDispose(value.scene)
      return
    }
    scene.add(value.scene)
    if (currentVrm) {
      mixer?.stopAllAction()
      mixer = undefined
      scene.remove(currentVrm.scene)
      VRMUtils.deepDispose(currentVrm.scene)
    }
    currentVrm = value
  })
  vrm.onProgress((progress) => {
    loadModelProgress.value = progress
    if (options.debug) {
      consola.info(
        'Loading model...',
        100.0 * (progress.loaded / progress.total),
        '%',
      )
    }
  })

  return {
    view: three.view,
    dispose() {
      disposed = true
      mixer?.stopAllAction()
      if (currentVrm)
        VRMUtils.deepDispose(currentVrm.scene)
      three.dispose()
      timer.dispose()
    },
    drawMpResults,
    loadModelProgress,
    /**
     * VRM CHARACTER SETUP
     */
    initScene() {
      if (!scene)
        scene = three.loadScene()
    },

    vrm,

    async initVRM(vrmOptions?: { url?: string }) {
      if (!scene)
        this.initScene()

      const vrmUrl = (vrmOptions && vrmOptions.url) || options.vrmUrl
      if (vrmUrl)
        await this.vrm.load(vrmUrl)
      else consola.error('缺少 VRM 模型链接')
    },

    /**
     * play animation by data
     * @param data
     */
    playCustomAnimation(data: ParsedLipTracksData) {
      const expressions = currentVrm?.expressionManager
      if (!expressions || !data.times.length)
        return
      const tracks: THREE.NumberKeyframeTrack[] = []
      for (const key of Object.keys(vowels) as (keyof typeof vowels)[]) {
        const name = expressions.getExpressionTrackName(vowels[key])
        if (name)
          tracks.push(new THREE.NumberKeyframeTrack(name, data.times, data.tracks[key]))
      }
      if (!tracks.length)
        return
      mixer?.stopAllAction()
      mixer = new THREE.AnimationMixer(currentVrm.scene)
      mixer.clipAction(new THREE.AnimationClip('lip', -1, tracks)).setLoop(THREE.LoopOnce, 1).play()
    },

    applyMotion,
    cameraVideo: () => unref(videoRef),
    initHolistic: () => useHolistic(options.visionWasm),

    async detectFrame(detector: HolisticLandmarker, video: HTMLVideoElement, timeMs: number) {
      const results = detector.detectForVideo(video, timeMs)
      const canvas = unref(mpCanvasRef)
      if (canvas && drawMpResults.value && video === unref(videoRef)) {
        const { drawResults } = await import('./mediapipe/draw')
        drawResults(canvas, video, results)
      }
      return fromHolistic(results)
    },
  }
}
