import { useStorage } from '@vueuse/core'

export function useStudioLanguage() {
  const english = useStorage('vtb-english', false)
  return {
    english,
    t: (zh: string, en: string) => english.value ? en : zh,
  }
}
