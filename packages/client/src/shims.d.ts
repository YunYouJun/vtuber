declare interface Window {
  // extend the window
}

// unplugin-vue-markdown compiles Markdown files to Vue components
declare module '*.md' {
  import type { ComponentOptions } from 'vue'

  const component: ComponentOptions
  export default component
}
