import { defineConfig } from 'tsup'

export default defineConfig({
  clean: true,
  minify: true,
  dts: true,
  entryPoints: ['./src/index.ts'],
  format: [
    'esm',
    'cjs',
  ],
  // Kalidokit's entry uses directory imports that native Node ESM cannot resolve.
  noExternal: ['kalidokit'],
  external: [
    '@mediapipe/tasks-vision',
    '@pixiv/three-vrm',
    'three',
    'vue',
    'consola',
  ],
})
