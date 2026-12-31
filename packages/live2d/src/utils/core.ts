// The Cubism adapter reads the SDK global as soon as it is imported.
let pending: Promise<void> | undefined

export function loadCore() {
  if (!pending) {
    pending = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js'
      script.onload = () => resolve()
      script.onerror = () => {
        pending = undefined
        script.remove()
        reject(new Error('Cubism Core unavailable'))
      }
      document.head.appendChild(script)
    })
  }
  return pending
}
