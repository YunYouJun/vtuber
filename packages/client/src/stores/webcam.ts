import { namespace } from '@vtuber/shared'
import { acceptHMRUpdate, defineStore } from 'pinia'

const { stream, enabled, start, stop } = useUserMedia({
  constraints: { video: true, audio: false },
})

export const useWebcamStore = defineStore('webcam', () => {
  const toggleEnabled = useToggle(enabled)
  const [isFlipped, toggleIsFlipped] = useToggle()
  const [show, toggleShow] = useToggle(true)

  // 摄像头画面是否铺满
  const fitHeight = useStorage(`${namespace}-fitHeight`, false)
  const toggleFitHeight = useToggle(fitHeight)

  return {
    start,
    stop,
    stream,
    enabled,
    show,

    isFlipped,
    fitHeight,
    toggleEnabled,
    toggleIsFlipped,
    toggleFitHeight,
    toggleShow,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useWebcamStore, import.meta.hot))
