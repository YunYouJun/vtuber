import { ref, unref } from 'vue'
import consola from 'consola'
import * as THREE from 'three'
import type { VRM } from '@pixiv/three-vrm'

import { useStorage } from '@vueuse/core'
import type { MaybeRef } from '@vueuse/shared'

import type * as mpHolistic from '@mediapipe/holistic'

import { VRMSchema } from '@pixiv/three-vrm'
import type { Landmarks } from './motion'
import { fromHolistic } from './motion'
import { drawResults, useHolistic } from './mediapipe'
import { animateVRM, useVrm } from './vrm'
import { useThree } from './three'
import type { ParsedLipTracksData } from './lip/parse'

export interface VtuberOptions {
  /**
   * 是否使用 CDN
   */
  cdn?: boolean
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
  let currentVrm: VRM

  let scene: THREE.Scene

  let holistic: Promise<mpHolistic.Holistic> | undefined

  function applyMotion(results: Landmarks, imageSize: { width: number, height: number }) {
    animateVRM({ type: 'kalidokit', vrm: currentVrm, imageSize, results })
  }

  const drawMpResults = useStorage(`${storageKey}-draw-mp-results`, false)

  const three = useThree(vrmCanvasRef)
  // Main Render Loop
  const clock = new THREE.Clock()

  let mixer: THREE.AnimationMixer

  three.onAnimate(() => {
    const delta = clock.getDelta()
    if (mixer)
      mixer.update(delta)

    if (currentVrm) {
      // Update model to render physics
      currentVrm.update(delta)
    }
  })

  const vrm = useVrm()
  vrm.onLoad((value) => {
    scene.add(value.scene)
    if (currentVrm)
      scene.remove(currentVrm.scene)
    currentVrm = value
    currentVrm.scene.rotation.y = Math.PI // Rotate model 180deg to face camera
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
      const animateLip = (vrm: VRM) => {
        if (!vrm.blendShapeProxy)
          return

        function generateLipTrack(name: 'A' | 'I' | 'O' | 'U' | 'E') {
          const trackName = vrm.blendShapeProxy!.getBlendShapeTrackName(VRMSchema.BlendShapePresetName[name])

          const lipTrack = new THREE.NumberKeyframeTrack(
            trackName!,
            data.times,
            data.tracks[name],
          )

          return lipTrack
        }

        const lipATrack = generateLipTrack('A')
        const lipITrack = generateLipTrack('I')
        const lipOTrack = generateLipTrack('O')
        const lipUTrack = generateLipTrack('U')
        const lipETrack = generateLipTrack('E')

        const clip = new THREE.AnimationClip(
          'lip', // name
          data.times[data.times.length - 1], // duration
          [lipATrack, lipITrack, lipOTrack, lipUTrack, lipETrack], // tracks
        )

        mixer = new THREE.AnimationMixer(vrm.scene)
        const action = mixer.clipAction(clip)
        action.setLoop(THREE.LoopOnce, 0)
        action.play()
      }

      animateLip(currentVrm)
    },

    applyMotion,
    cameraVideo: () => unref(videoRef),

    async initHolistic() {
      holistic ??= useHolistic({ cdn: options.cdn })
      try {
        const detector = await holistic
        detector.reset()
        return detector
      }
      catch (error) {
        holistic = undefined
        throw error
      }
    },

    async detectFrame(detector: mpHolistic.Holistic, video = unref(videoRef)) {
      if (!video)
        throw new Error('视频未就绪')
      let points: Landmarks = {}
      detector.onResults((results) => {
        const canvas = unref(mpCanvasRef)
        if (canvas && drawMpResults.value && video === unref(videoRef))
          drawResults(canvas, video, results, options.cdn)
        points = fromHolistic(results)
      })
      await detector.send({ image: video })
      return points
    },

    async disposeDetector() {
      const detector = await holistic
      await detector?.close()
    },
  }
}
