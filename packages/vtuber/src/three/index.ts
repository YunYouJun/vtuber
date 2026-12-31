import type { VtuberOptions } from '../kalidokit'
import { createEventHook } from '@vueuse/core'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { unref } from 'vue'

export function useThree(vrmCanvasRef: VtuberOptions['vrmCanvasRef']) {
  const animateEvent = createEventHook()
  let view = (_direction: number) => {}
  let dispose = () => {}
  return {
    loadScene() {
      const canvas = unref(vrmCanvasRef)
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
      if (!canvas)
        document.body.appendChild(renderer.domElement)
      const scene = new THREE.Scene()
      const sun = new THREE.DirectionalLight(0xFFFFFF, 1.45)
      sun.position.set(-1, 2, 3)
      scene.add(sun, new THREE.AmbientLight(0xFFFFFF, 0.86))
      const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100)
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.minDistance = 0.32
      controls.maxDistance = 6
      controls.target.set(0, 1.36, 0)
      camera.position.set(0, 1.36, 1.17)
      controls.saveState()
      controls.update()
      view = (direction) => {
        if (!direction)
          controls.reset()
        else if (direction > 0)
          controls.dollyIn(0.82)
        else
          controls.dollyOut(0.82)
        controls.update()
      }
      function resize() {
        camera.aspect = window.innerWidth / window.innerHeight
        // Leave room for the toolbar and lateral head movement on portrait screens.
        camera.fov = THREE.MathUtils.clamp(23 / camera.aspect, 35, 55)
        camera.updateProjectionMatrix()
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setSize(window.innerWidth, window.innerHeight)
      }
      resize()
      window.addEventListener('resize', resize)
      renderer.setAnimationLoop(() => {
        controls.update()
        animateEvent.trigger(null)
        renderer.render(scene, camera)
      })
      dispose = () => {
        window.removeEventListener('resize', resize)
        renderer.setAnimationLoop(null)
        controls.dispose()
        renderer.dispose()
        if (!canvas)
          renderer.domElement.remove()
      }
      return scene
    },
    view: (direction: number) => view(direction),
    dispose: () => dispose(),
    onAnimate: animateEvent.on,
  }
}
