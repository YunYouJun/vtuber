<script setup lang="ts">
import { Camera, FolderOpen, ScanFace, Square, Video } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useStudioLanguage } from '../../../shared/src/studio'
import StudioShell from '../../../shared/src/StudioShell.vue'
import { parseMotion, playMotion } from '../../../vtuber/src/motion'
import { loadCore } from '../utils/core'
import { startCamera } from '../utils/mediapipe'

defineProps<{ standalone?: boolean }>()
const { t } = useStudioLanguage()
const camera = ref(false)
const preview = ref(true)
const guides = ref(true)
const errorText = ref('')
let stage: Awaited<ReturnType<typeof import('../utils/live2d').main>> | undefined

let disposed = false

const ready = ref(false)
const busy = ref(false)
const message = ref('')
const input = ref<HTMLInputElement>()
const cancel = shallowRef<() => void>()

function stop() {
  cancel.value?.()
  cancel.value = undefined
  busy.value = false
  camera.value = false
  message.value = ''
}

async function run(file?: File) {
  if (!stage)
    return
  const { applyFace } = stage
  message.value = ''
  busy.value = true
  try {
    if (!file) {
      message.value = t('正在准备面捕…', 'Preparing capture…')
      const stopCamera = await startCamera(applyFace, (error) => {
        message.value = error instanceof Error
          ? error.message
          : '捕捉失败'
        camera.value = false
        cancel.value = undefined
        busy.value = false
      })
      if (disposed) {
        stopCamera()
      }
      else {
        camera.value = true
        message.value = ''
        cancel.value = stopCamera
      }
      return
    }
    const clip = parseMotion(await file.text())
    if (disposed)
      return
    if (!clip.frames.some(frame => frame.faceLandmarks))
      throw new Error('此动作没有面部关键点')
    message.value = t('正在回放动作', 'Playing motion')
    cancel.value = playMotion(clip, frame => applyFace(frame.faceLandmarks, clip), stop)
  }
  catch (error) {
    stop()
    message.value = error instanceof Error
      ? error.message
      : '加载失败'
  }
}

function importMotion() {
  const file = input.value?.files?.[0]
  if (input.value && file) {
    input.value.value = ''
    run(file)
  }
}

async function setup() {
  errorText.value = ''
  try {
    await loadCore()
    const api = await import('../utils/live2d')
    if (disposed)
      return
    stage = await api.main()
    if (disposed)
      stage.destroy()
    else
      ready.value = true
  }
  catch {
    errorText.value = t('小云加载失败，请检查网络', 'Could not load Xiao Yun')
  }
}
onMounted(setup)
onBeforeUnmount(() => {
  disposed = true
  stop()
  stage?.destroy()
})
</script>

<template>
  <StudioShell live :standalone="standalone" :name="t('小云', 'Xiao Yun')" :ready="ready" :active="busy" :error="errorText" @retry="setup" @view="stage?.view($event)">
    <canvas id="live2d" class="avatar" />
    <div v-show="camera && preview" class="feed">
      <video muted playsinline class="input_video" />
      <canvas v-show="guides" class="guides" />
    </div>
    <template #motion>
      <input ref="input" type="file" hidden accept=".json" @change="importMotion">
      <button v-if="busy" class="stop" :disabled="!cancel" @click="stop">
        <Square />{{ t('停止', 'Stop') }}
      </button>
      <template v-else>
        <button class="primary" :disabled="!ready" @click="run()">
          <Video />{{ t('开启摄像头', 'Camera') }}
        </button>
        <button :disabled="!ready" @click="input?.click()">
          <FolderOpen />{{ t('导入动作 JSON', 'Open JSON') }}
        </button>
      </template>
      <button v-if="message" class="toast" aria-live="polite" @click="message = ''">
        {{ message }}
      </button>
    </template>
    <template #settings>
      <button class="row" role="switch" :aria-checked="preview" @click="preview = !preview">
        <Camera aria-hidden="true" />{{ t('摄像头预览', 'Camera preview') }}<b>{{ preview ? t('开', 'On') : t('关', 'Off') }}</b>
      </button>
      <button class="row" role="switch" :aria-checked="guides" @click="guides = !guides">
        <ScanFace aria-hidden="true" />{{ t('绘制标记', 'Landmarks') }}<b>{{ guides ? t('开', 'On') : t('关', 'Off') }}</b>
      </button>
    </template>
  </StudioShell>
</template>
