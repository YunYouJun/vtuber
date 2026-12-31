declare interface Window {
  Camera: typeof import('@mediapipe/camera_utils').Camera
  FaceMesh: typeof import('@mediapipe/face_mesh').FaceMesh
  FACEMESH_TESSELATION: typeof import('@mediapipe/face_mesh').FACEMESH_TESSELATION
  drawConnectors: typeof import('@mediapipe/drawing_utils').drawConnectors
  drawLandmarks: typeof import('@mediapipe/drawing_utils').drawLandmarks
}

// with vite-plugin-vue-markdown, markdown files can be treated as Vue components
declare module '*.md' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent<object, object, any>
  export default component
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent<object, object, any>
  export default component
}
