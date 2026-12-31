# use-vtuber

Realize Vtuber by Vue3 Composition API.

```bash
pnpm add use-vtuber
```

Use Vue 3 and VueUse with the workspace package. Three.js, three-vrm and MediaPipe Tasks Vision are runtime dependencies. The example apps serve the matching WASM files from the build. If you omit `visionWasm`, the Tasks resolver uses its default CDN.

## Usage

```ts
const vtuber = useVtuber({
  vrmUrl: 'https://v.yyj.moe/models/vrm/alicia-solid.vrm',
  // mediapipe canvas
  mpCanvasRef,
  // vrm canvas
  vrmCanvasRef,
  // web camera video
  videoRef,
})
```
