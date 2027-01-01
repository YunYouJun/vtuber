<script setup lang="ts">
import { ArrowLeftRight, AudioLines, Camera, Check, Maximize, PictureInPicture2, ScanFace, Upload, Video } from '@lucide/vue'
import { modelList } from '@vtuber/shared'
import { useVtuber } from 'vtuber'
import { parseLipData } from 'vtuber/lip/parse'
import { useVtuberStore } from '~/stores/vtuber'
import { useWebcamStore } from '~/stores/webcam'
import { useStudioLanguage } from '../../../shared/src/studio'
import StudioShell from '../../../shared/src/StudioShell.vue'
import { visionWasm } from '../../../shared/src/vision'
import WebCamera from '../components/internals/WebCamera.vue'

const { t } = useStudioLanguage()
const store = useVtuberStore()
const webcam = useWebcamStore()
const ready = ref(false)
const busy = ref(false)
const active = ref(false)
const name = ref('Alicia Solid')
const error = ref('')
const drag = ref(false)
const upload = ref<HTMLInputElement>()
const pip = ref<HTMLVideoElement>()
const webCamera = ref<InstanceType<typeof WebCamera>>()
const reduced = usePreferredReducedMotion()
const videoRef = computed(() => webCamera.value?.video)
const mpCanvasRef = ref<HTMLCanvasElement>()
const vrmCanvasRef = ref<HTMLCanvasElement>()
const defaultModel = '/models/vrm/alicia-solid.vrm'
const studio = useVtuber({
  vrmUrl: defaultModel,
  mpCanvasRef,
  vrmCanvasRef,
  videoRef,
  visionWasm,
})
store.setInstance(studio)
const models = [
  { name: 'Alicia Solid', url: defaultModel },
  ...modelList.filter(m => m.name !== 'Alicia Solid'),
]
const canPip = computed(() => typeof document !== 'undefined' && document.pictureInPictureEnabled)
let disposed = false
let idle: ((time: number) => void) | undefined
useRafFn(({ timestamp }) => {
  if (!active.value && reduced.value !== 'reduce' && !document.hidden)
    idle?.(timestamp)
})
watch([active, reduced], () => idle?.(0))

async function load(url = defaultModel, label = 'Alicia Solid') {
  if (busy.value || active.value)
    return
  busy.value = true
  error.value = ''
  try {
    const vrm = await studio.vrm.load(url)
    if (disposed)
      return
    const left = vrm.humanoid.getNormalizedBoneNode('leftUpperArm')
    const right = vrm.humanoid.getNormalizedBoneNode('rightUpperArm')
    if (left)
      left.rotation.z = 1.2
    if (right)
      right.rotation.z = -1.2
    idle = (time) => {
      const phase = time % 4600
      const blink = phase < 200
        ? Math.sin(Math.PI * phase / 200)
        : 0
      vrm.expressionManager?.setValue('blink', blink)
      vrm.scene.position.y = Math.sin(time / 720) * 0.004
    }
    name.value = label
    store.curModelUrl = url.startsWith('blob:')
      ? defaultModel
      : url
    studio.view(0)
    ready.value = true
  }
  catch {
    error.value = t('角色加载失败，请检查模型或网络', 'Could not load avatar')
  }
  finally {
    busy.value = false
  }
}

async function fromFile(file?: File) {
  drag.value = false
  if (!file || active.value || busy.value)
    return
  if (!/\.vrm$/i.test(file.name)) {
    error.value = t('请选择 .vrm 文件', 'Choose a .vrm file')
    return
  }
  const url = URL.createObjectURL(file)
  try {
    await load(url, file.name.slice(0, -4))
  }
  finally {
    URL.revokeObjectURL(url)
    if (upload.value)
      upload.value.value = ''
  }
}

function stopPip() {
  const stream = pip.value?.srcObject as MediaStream | null
  stream?.getTracks().forEach(track => track.stop())
  if (pip.value)
    pip.value.srcObject = null
}
async function picture() {
  if (!pip.value || !vrmCanvasRef.value)
    return
  try {
    if (document.pictureInPictureElement)
      return await document.exitPictureInPicture()
    pip.value.srcObject = vrmCanvasRef.value.captureStream()
    await pip.value.play()
    await pip.value.requestPictureInPicture()
  }
  catch {
    stopPip()
    error.value = t('无法开启画中画', 'Picture-in-picture unavailable')
  }
}
async function lips() {
  const data = await fetch('/data/english.json').then(res => res.json())
  studio.playCustomAnimation(parseLipData(data))
}
onMounted(() => {
  studio.initScene()
  load()
})
onBeforeUnmount(() => {
  disposed = true
  stopPip()
  webcam.stop()
  studio.dispose()
  store.instance = undefined
})
</script>

<template>
  <StudioShell
    :name="name" :ready="ready" :active="active" :error="error" :dismissible="ready"
    :loading="store.loadPercent > 0 ? `${t('加载角色', 'Loading')} ${store.loadPercent}%` : undefined"
    @view="studio.view" @retry="ready ? error = '' : load()"
  >
    <canvas ref="vrmCanvasRef" class="avatar vrm-canvas" @dragover.prevent="drag = true" @dragleave="drag = false" @drop.prevent="fromFile($event.dataTransfer?.files[0])" />
    <div v-if="drag || (busy && ready)" class="notice glass" style="pointer-events:none">
      {{ drag ? t('放下 VRM 文件', 'Drop VRM here') : t('切换角色中…', 'Loading…') }}
    </div>
    <WebCamera v-show="store.showWebcam && webcam.enabled" ref="webCamera">
      <canvas v-show="store.drawingGuides" ref="mpCanvasRef" class="pointer-events-none absolute left-0 top-0 w-full rotate-y-180 transform" :style="webcam.fitHeight ? { height: '100%' } : {}" />
    </WebCamera>
    <video ref="pip" muted playsinline hidden @leavepictureinpicture="stopPip" />
    <input ref="upload" type="file" accept=".vrm" hidden @change="fromFile(upload?.files?.[0])">
    <template #motion>
      <MotionControls :ready="ready && !busy" @active="active = $event" />
    </template>
    <template #models="{ close }">
      <button class="row" :disabled="busy || active" @click="upload?.click(); close()">
        {{ t('导入本地 VRM', 'Open local VRM') }}<Upload />
      </button>
      <button v-for="m in models" :key="m.url" class="row" :disabled="busy || active" @click="load(m.url, m.name); close()">
        {{ m.name }}<Check v-if="m.name === name" />
      </button>
    </template>
    <template #settings>
      <button
        v-for="[icon, label, value, action] in [
          [Camera, t('摄像头预览', 'Camera preview'), store.showWebcam, store.toggleShowWebcam],
          [Video, t('显示原始画面', 'Show video'), webcam.show, webcam.toggleShow],
          [ScanFace, t('绘制标记', 'Landmarks'), store.drawingGuides, store.toggleGuides],
          [ArrowLeftRight, t('水平翻转', 'Mirror'), webcam.isFlipped, webcam.toggleIsFlipped],
          [Maximize, t('画面填充', 'Fill preview'), webcam.fitHeight, webcam.toggleFitHeight],
        ] as const" :key="label" class="row" role="switch" :aria-checked="value" @click="action()"
      >
        <component :is="icon" aria-hidden="true" />{{ label }}<b>{{ value ? t('开', 'On') : t('关', 'Off') }}</b>
      </button>
      <button v-if="canPip" class="row" @click="picture">
        <PictureInPicture2 aria-hidden="true" />{{ t('画中画', 'Picture in picture') }}
      </button>
      <button class="row" :disabled="active || !ready" @click="lips">
        <AudioLines aria-hidden="true" />{{ t('嘴形演示', 'Lip demo') }}
      </button>
    </template>
  </StudioShell>
</template>

<route lang="yaml">
meta:
  layout: fullscreen
</route>
