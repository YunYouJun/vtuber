import type { VRM } from '@pixiv/three-vrm'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'
import { createEventHook } from '@vueuse/core'

export * from './animate'

export function useVrm() {
  const loadEvent = createEventHook<VRM>()
  const progressEvent = createEventHook<ProgressEvent<EventTarget>>()

  return {
    onLoad: loadEvent.on,
    onProgress: progressEvent.on,
    async load(url: string) {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
      const loader = new GLTFLoader()
      loader.register(parser => new VRMLoaderPlugin(parser))
      try {
        const gltf = await loader.loadAsync(url, progress => progressEvent.trigger(progress))
        const vrm: VRM | undefined = gltf.userData.vrm
        if (!vrm)
          throw new Error('文件中没有 VRM 模型')
        VRMUtils.combineSkeletons(vrm.scene)
        VRMUtils.rotateVRM0(vrm)
        await loadEvent.trigger(vrm)
        return vrm
      }
      catch (error) {
        await progressEvent.trigger(new ProgressEvent('error'))
        throw error
      }
    },
  }
}
