import { useEventListener } from '@vueuse/core'
import { onMounted, ref } from 'vue'

interface HostEnvironment {
  safeAreaInsets?: Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>
  capsuleVisible?: boolean
  capsuleRect?: { x: number, y: number, width: number, height: number }
}

export function useStudioInsets() {
  const style = ref<Record<string, string>>({})
  let revision = 0
  async function refresh() {
    const { ylf } = window as Window & { ylf?: { getEnv?: () => Promise<HostEnvironment> } }
    if (!ylf?.getEnv)
      return

    const request = ++revision
    try {
      const env = await ylf.getEnv()
      if (request !== revision)
        return

      const safe = env.safeAreaInsets ?? {}
      const rect = env.capsuleRect
      let top = safe.top ?? 0
      // A title bar outside the web view has a negative y coordinate.
      if (env.capsuleVisible && rect && rect.y + rect.height > top && rect.y < top + 72 && rect.x < window.innerWidth && rect.width > 0)
        top = rect.y + rect.height + 4
      style.value = {
        '--host-top': `${top}px`,
        '--host-right': `${safe.right ?? 0}px`,
        '--host-bottom': `${safe.bottom ?? 0}px`,
        '--host-left': `${safe.left ?? 0}px`,
      }
    }
    catch {
      // The native bridge may be unavailable while the web view is resuming.
      if (request === revision)
        style.value = {}
    }
  }

  onMounted(refresh)
  useEventListener('resize', refresh)
  useEventListener('pageshow', refresh)
  useEventListener('focus', refresh)
  return style
}
