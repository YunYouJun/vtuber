<script setup lang="ts">
import { applyFace, main } from '~/utils/live2d'
import { startCamera } from '~/utils/mediapipe'
import { parseMotion, playMotion } from '../../../vtuber/src/motion'

let disposed = false
let destroy: (() => void) | undefined
const ready = ref(false)
const busy = ref(false)
const message = ref('')
const input = ref<HTMLInputElement>()
const cancel = shallowRef<() => void>()

function stop() {
  cancel.value?.()
  cancel.value = undefined
  busy.value = false
}

async function run(file?: File) {
  message.value = ''
  busy.value = true
  try {
    if (!file) {
      const stopCamera = await startCamera(applyFace, (error) => {
        message.value = error instanceof Error ? error.message : '捕捉失败'
        cancel.value = undefined
        busy.value = false
      })
      if (disposed)
        stopCamera()
      else
        cancel.value = stopCamera
      return
    }
    const clip = parseMotion(await file.text())
    if (disposed)
      return
    if (!clip.frames.some(frame => frame.faceLandmarks))
      throw new Error('此动作没有面部关键点')
    cancel.value = playMotion(clip, frame => applyFace(frame.faceLandmarks, clip), stop)
  }
  catch (error) {
    stop()
    message.value = error instanceof Error ? error.message : '加载失败'
  }
}

function importMotion() {
  const file = input.value?.files?.[0]
  if (input.value && file) {
    input.value.value = ''
    run(file)
  }
}

onMounted(async () => {
  try {
    destroy = await main()
    if (disposed)
      destroy()
    else
      ready.value = true
  }
  catch {
    message.value = 'Live2D 模型加载失败，请检查网络后刷新'
  }
})
onBeforeUnmount(() => {
  disposed = true
  stop()
  destroy?.()
})
</script>

<template>
  <div class="motion-controls">
    <input ref="input" type="file" hidden accept=".json" @change="importMotion">
    <button v-if="busy" :disabled="!cancel" @click="stop">
      停止
    </button>
    <template v-else>
      <button :disabled="!ready" @click="run()">
        开启摄像头
      </button>
      <button :disabled="!ready" @click="input?.click()">
        导入动作 JSON
      </button>
    </template>
    <span role="status">{{ message }}</span>
  </div>
  <video muted playsinline class="input_video" width="1280px" height="720px" />
  <div class="preview">
    <canvas class="guides" />
    <section>
      <a class="current" href="/live2d/"><p>Live2D</p></a>
    </section>
  </div>
  <canvas id="live2d" />
</template>

<route lang="yaml">
meta:
  layout: home
</route>

<style lang="scss">
.motion-controls {
  position: fixed;
  z-index: 3;
  top: 16px;
  left: 16px;
  display: flex;
  gap: 12px;
  align-items: center;
}
.motion-controls button {
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 24px;
  color: white;
  background: #137dbd;
}

video {
  position: absolute;
  right: 0;
  bottom: 0;

  width: 200px;
  height: auto;
  transform: scale(-1, 1);
}

.guides {
  position: absolute;
  bottom: 0;
  left: 0;
  height: auto;
  width: 100%;
  z-index: 1;
}

a,
a:visited,
a:link {
  text-decoration: none;
  color: #222;
  display: inline-block;
}
a:hover,
a:visited:hover,
a:link:hover {
  color: #13a3f3;
  cursor: pointer;
}

.preview {
  display: flex;
  flex-direction: column;
  position: absolute;
  bottom: 16px;
  right: 16px;
  overflow: hidden;
  border-radius: 8px;
}
video {
  max-width: 400px;
  height: auto;
  transform: scale(-1, 1);
  opacity: 0.5;
}
.preview canvas {
  transform: scale(-1, 1);
}
body {
  margin: 0;
}
canvas {
  display: block;
}
.guides {
  position: absolute;
  bottom: 0;
  left: 0;
  height: auto;
  width: 100%;
  z-index: 1;
}
section {
  position: absolute;
  bottom: 0;
  right: 0;
  padding: 32px 0 16px 0;
  display: flex;
  justify-content: center;
  width: 100%;
  background: rgb(0, 0, 0);
  background: linear-gradient(0deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0) 100%);
  color: white;
  z-index: 2;
  /* border-radius: 40px; */
}
p {
  color: white;
  padding: 8px 16px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen-Sans, Ubuntu, Cantarell, 'Helvetica Neue',
    sans-serif;
  margin: 0;
}
.preview a {
  border-radius: 24px;
  margin: 0 4px;
}
.preview a:hover {
  background: #ffffff20;
}
a.current {
  background: #13a3f3;
  pointer-events: none;
}

.linkOut {
  position: absolute;
  bottom: 16px;
  left: 16px;
  display: inline;
  color: black;
  padding: 0;
}
</style>
