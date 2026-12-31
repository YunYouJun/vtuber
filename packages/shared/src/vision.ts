// Use the same release for the JS bindings, Emscripten loader and binary.
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'

export const visionWasm = { wasmLoaderPath, wasmBinaryPath }
