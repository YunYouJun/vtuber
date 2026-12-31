import { acceptHMRUpdate, defineStore } from 'pinia'
import { useToggle } from '@vueuse/core'

import type { useVtuber } from 'vtuber'

export const useVtuberStore = defineStore('vtuber', () => {
  const instance = shallowRef<ReturnType<typeof useVtuber>>()
  const drawingGuides = computed(() => instance.value?.drawMpResults.value ?? false)

  function toggleGuides() {
    if (instance.value)
      instance.value.drawMpResults.value = !drawingGuides.value
  }

  /**
   * 是否显示 Webcam 摄像头
   */
  const [showWebcam, toggleShowWebcam] = useToggle(true)

  // const curModelUrl = ref(
  //   isDev ? '/models/vrm/xiao-el.vrm' : '/models/vrm/alicia-solid.vrm',
  // )
  const curModelUrl = ref('/models/vrm/alicia-solid.vrm')

  /**
   * 模型加载百分比
   */
  const loadPercent = computed(() => {
    const progress = instance.value && unref(instance.value.loadModelProgress)
    let percent = 0
    if (progress) {
      if (progress.type === 'error') {
        percent = -1
      }
      else {
        percent = Math.floor(progress.loaded / progress.total * 100)
      }
    }
    return percent
  })

  /**
   * 设置实例
   * @param vtuber
   */
  const setInstance = (vtuber: ReturnType<typeof useVtuber>) => {
    instance.value = markRaw(vtuber)
  }

  return {
    instance,
    drawingGuides,
    toggleGuides,

    showWebcam,
    curModelUrl,
    loadPercent,

    setInstance,
    toggleShowWebcam,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useVtuberStore, import.meta.hot))
