<script setup lang="ts">
import type { MotionClip } from 'vtuber'
import { parseMotion, playMotion, snapshot } from 'vtuber'
import { useVtuberStore } from '~/stores/vtuber'
import { useWebcamStore } from '~/stores/webcam'

const store = useVtuberStore()
const webcam = useWebcamStore()
const videoInput = ref<HTMLInputElement>()
const motionInput = ref<HTMLInputElement>()
const mode = ref<'idle' | 'camera' | 'video' | 'play'>('idle')
const recording = ref(false)
const status = ref('')
const busy = computed(() => mode.value !== 'idle')
let controller: AbortController | undefined
let cancelPlayback: (() => void) | undefined
let clip: MotionClip | undefined

function download() {
  const data = clip
  clip = undefined
  recording.value = false
  if (!data?.frames.some(f => f.faceLandmarks || f.poseWorldLandmarks || f.leftHandLandmarks || f.rightHandLandmarks)) {
    status.value = '未检测到动作'
    return
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  link.download = 'motion.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  status.value = `已导出 ${data.frames.length} 帧`
}

function stop() {
  controller?.abort()
  cancelPlayback?.()
  cancelPlayback = undefined
  status.value = ''
  if (mode.value === 'play')
    mode.value = 'idle'
}

function seek(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    function finish(event: Event) {
      video.removeEventListener('seeked', finish)
      video.removeEventListener('error', finish)
      signal.removeEventListener('abort', finish)
      if (event.type === 'seeked')
        resolve()
      else
        reject(new Error('无法读取视频'))
    }
    signal.addEventListener('abort', finish)
    video.addEventListener('error', finish)
    video.addEventListener('seeked', finish)
    video.currentTime = time
  })
}

async function capture(file?: File) {
  const instance = store.instance
  if (!instance || busy.value)
    return
  const video = file ? document.createElement('video') : instance.cameraVideo()
  if (!video)
    return
  mode.value = file ? 'video' : 'camera'
  controller = new AbortController()
  const { signal } = controller
  video.muted = true
  video.playsInline = true
  let detector: Awaited<ReturnType<typeof instance.initHolistic>> | undefined
  status.value = '正在准备动作捕捉…'
  try {
    if (file) {
      video.src = URL.createObjectURL(file)
    }
    else {
      const stream = webcam.stream ?? await webcam.start()
      if (!stream)
        throw new Error('摄像头不可用')
      await nextTick()
      if (video.srcObject !== stream)
        video.srcObject = stream
    }
    if (signal.aborted)
      return
    await video.play()
    if (file) {
      video.pause()
      if (!Number.isFinite(video.duration))
        throw new Error('视频时长无效')
    }
    detector = await instance.initHolistic()
    const size = { width: video.videoWidth, height: video.videoHeight }
    let start = 0
    let previous = -1
    status.value = ''
    for (let i = 0; !signal.aborted; i++) {
      if (file) {
        const time = i / 15
        if (time >= video.duration)
          break
        await seek(video, time, signal)
        status.value = `提取动作 ${Math.floor(time / video.duration * 100)}%`
      }
      else {
        await new Promise(requestAnimationFrame)
        if (!webcam.enabled || signal.aborted)
          break
        if (video.currentTime <= previous)
          continue
      }
      // Seeking can round currentTime to a previously decoded frame.
      previous = file ? i / 15 : video.currentTime
      const points = await instance.detectFrame(detector, video, previous * 1000)
      if (signal.aborted)
        break
      if (file || recording.value) {
        if (!clip) {
          clip = { format: 'vtuber/landmarks@1', ...size, frames: [] }
          start = previous
        }
        clip.frames.push({ timeMs: (previous - start) * 1000, ...snapshot(points) })
      }
      instance.applyMotion(points, size)
    }
    if ((file && !signal.aborted) || recording.value)
      download()
  }
  catch (error) {
    if (!signal.aborted)
      status.value = error instanceof Error ? error.message : '动作捕捉失败'
  }
  finally {
    video.pause()
    if (file)
      URL.revokeObjectURL(video.src)
    else
      webcam.stop()
    recording.value = false
    clip = undefined
    mode.value = 'idle'
    detector?.close()
  }
}

async function selectFile(input: HTMLInputElement, isVideo: boolean) {
  const file = input.files?.[0]
  input.value = ''
  if (!file || busy.value)
    return
  if (isVideo)
    return capture(file)
  try {
    const data = parseMotion(await file.text())
    if (busy.value || !store.instance)
      return
    mode.value = 'play'
    status.value = '正在回放动作'
    cancelPlayback = playMotion(data, frame => store.instance?.applyMotion(frame, data), stop)
  }
  catch (error) {
    status.value = error instanceof Error ? error.message : '动作文件读取失败'
  }
}

onBeforeUnmount(stop)
</script>

<template>
  <input ref="videoInput" hidden type="file" accept="video/*" @change="selectFile(videoInput!, true)">
  <input ref="motionInput" hidden type="file" accept=".json" @change="selectFile(motionInput!, false)">
  <IconButton :active="busy" :title="busy ? '停止' : '捕捉身体'" @click="busy ? stop() : capture()">
    <i-ri-stop-fill v-if="busy" />
    <i-ri-body-scan-line v-else />
  </IconButton>
  <IconButton v-if="mode === 'camera'" :active="recording" :title="recording ? '结束并导出动作' : '录制动作'" @click="recording ? download() : recording = true">
    <i-ri-record-circle-line :class="{ 'text-red-500': recording }" />
  </IconButton>
  <IconButton :disabled="busy" title="从视频提取动作" @click="videoInput?.click()">
    <i-ri-film-line />
  </IconButton>
  <IconButton :disabled="busy" title="导入动作 JSON" @click="motionInput?.click()">
    <i-ri-folder-open-line />
  </IconButton>
  <button v-if="status" class="absolute bottom-full rounded bg-black/80 px-3 py-1 text-sm text-white" aria-live="polite" @click="status = ''">
    {{ status }}
  </button>
</template>
