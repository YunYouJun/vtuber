<script setup lang="ts">
import { useWebcamStore } from '~/stores/webcam'

const webcamStore = useWebcamStore()

const namespace = 'vtb'

const size = useStorage(
  `${namespace}-webcam-size`,
  Math.min(200, Math.max(110, Math.round(globalThis.innerWidth / 7))),
)
const position = useStorage(`${namespace}-webcam-pos`, {
  x: globalThis.innerWidth - size.value - 20,
  y: globalThis.innerHeight - size.value - 112,
})

const frame = ref<HTMLElement>()
const handler = ref<HTMLDivElement>()
const video = ref<HTMLVideoElement>()

defineExpose({
  video,
})

watchEffect(() => {
  if (video.value)
    video.value.srcObject = webcamStore.stream ?? null
}, { flush: 'post' })

const { style: containerStyle, x, y } = useDraggable(
  frame,
  {
    initialValue: position,
    onMove(pos) { position.value = pos },
    onEnd: keepVisible,
  },
)

const { isDragging: handlerDown } = useDraggable(
  handler,
  {
    onEnd: keepVisible,
    onMove({ x, y }) {
      size.value = Math.max(
        80,
        Math.min(x - position.value.x, y - position.value.y) / 0.8536,
      )
    },
  },
)

const frameStyle = computed(() => ({
  width: `${size.value}px`,
  height: `${size.value}px`,
}))

const handleStyle = computed(() => ({
  width: '1rem',
  height: '1rem',
  // 0.5 + 0.5 / sqrt(2)
  top: `${size.value * 0.8536 - 7}px`,
  left: `${size.value * 0.8536 - 7}px`,
  cursor: 'nwse-resize',
}))

const controls = shallowRef<HTMLElement | null>(null)
function keepVisible() {
  const bounds = controls.value?.getBoundingClientRect()
  if (!bounds)
    return
  const top = bounds.top + 64
  const bottom = bounds.bottom - 96
  size.value = Math.min(size.value, bounds.width - 32, Math.max(80, bottom - top))
  x.value = Math.max(bounds.left, Math.min(x.value, bounds.right - size.value))
  y.value = Math.max(top, Math.min(y.value, bottom - size.value))
  position.value = { x: x.value, y: y.value }
}
onMounted(() => {
  controls.value = frame.value?.closest('.studio')?.querySelector<HTMLElement>('.studio-controls') ?? null
  keepVisible()
})
useResizeObserver(controls, keepVisible)

const isRounded = ref(true)

const videoClass = computed(() => {
  const classes = []
  if (isRounded.value) {
    classes.push('object-cover')
    classes.push('rounded-full')
  }
  if (!webcamStore.show)
    classes.push('invisible')

  return classes
})
</script>

<template>
  <div class="webcam-preview fixed cursor-move touch-none" :style="containerStyle">
    <div
      ref="frame"
      class="flex items-center justify-center overflow-hidden bg-dark-300 bg-opacity-30 shadow-lg"
      :class="isRounded ? ['object-cover', 'rounded-full'] : ''"
      :style="frameStyle"
    >
      <video
        id="webcamVideo"
        ref="video"
        playsinline
        autoplay
        muted
        volume="0"
        class="rotate-y-180 transform"
        :class="videoClass"
        :style="webcamStore.fitHeight ? { height: '100%' } : { width: '100%' }"
      />

      <slot />
    </div>

    <div
      ref="handler"
      class="absolute bottom-0 right-0 z-30 rounded-full bg-gray-100 shadow dark:(border border-gray-300) hover:opacity-100"
      :style="handleStyle"
      :class="[
        handlerDown ? '!opacity-100' : '',
        webcamStore.enabled ? 'bg-green-500' : '',
      ]"
    />
  </div>
</template>
