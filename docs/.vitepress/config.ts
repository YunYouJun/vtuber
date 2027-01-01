import type { DefaultTheme } from 'vitepress'
import { katex } from '@mdit/plugin-katex'
import { defineConfig } from 'vitepress'
// eslint-disable-next-line antfu/no-import-node-modules-by-path
import { baseConfig } from '../node_modules/vitepress-theme-you/src/config/index.ts'

export default defineConfig({
  extends: baseConfig,

  title: 'Vtuber',
  description: '在浏览器里捕捉动作，用 VRM 和 Live2D 回放',

  themeConfig: {
    logo: {
      light: '/favicon.svg',
      dark: '/favicon.dark.svg',
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/YunYouJun/vtuber' },
    ],

    // iconClass: 'i-ri-ghost-line',

    nav: [
      { text: '在线示例', link: 'https://vtuber.yunyoujun.cn' },
    ],

    sidebar: {
      '/guide/': getGuideSidebar(),
    },

    footer: {
      copyright: 'Copyright © 2020 YunYouJun',
    },
  },

  head: [
    [
      'link',
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    ],
    [
      'meta',
      { name: 'author', content: 'YunYouJun' },
    ],
  ],

  markdown: {
    config: (md) => {
      md.use(katex)
    },
  },
})

/**
 * 获取导航侧边栏
 */
function getGuideSidebar(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: '指南',
      items: [
        { text: 'Why Web VTuber?', link: '/guide/index' },
        { text: '录制与回放', link: '/guide/extensions' },
        { text: 'VRM', link: '/guide/vrm' },
        { text: '早期实验 · 68 点人脸识别', link: '/guide/start' },
        { text: '参考', link: '/guide/ref' },
        { text: '细节', link: '/guide/details' },
        { text: '解决方案', link: '/guide/solutions' },
        { text: 'FAQ', link: '/guide/faq' },
      ],
    },
  ]
}
