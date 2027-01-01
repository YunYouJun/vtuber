<script setup lang="ts">
import { Box, Check, ChevronDown, CircleHelp, Expand, Eye, EyeOff, Focus, Languages, Layers, LoaderCircle, Maximize, Minus, Moon, Palette, Plus, Settings2, Shrink, Sun, X } from '@lucide/vue'
import { useDark, useEventListener, useFps, useFullscreen, useStorage } from '@vueuse/core'
import { ref } from 'vue'
import { useStudioInsets } from './host'
import { useStudioLanguage } from './studio'
import './studio.css'

defineProps<{
  live?: boolean
  standalone?: boolean
  name: string
  ready: boolean
  loading?: string
  error?: string
  dismissible?: boolean
  active?: boolean
}>()
defineEmits<{ view: [amount: number], retry: [] }>()
const { t, english } = useStudioLanguage()
const insets = useStudioInsets()
const fps = useFps({ every: 30 })
const dark = useDark()
const { isFullscreen, toggle, isSupported } = useFullscreen()
const panel = ref('')
const clean = ref(false)
const bg = useStorage('vtb-background', 'studio')
const backgrounds = [
  [
    'studio',
    '柔光',
    'Studio',
    'linear-gradient(130deg,#c9ebff,#b69bff)',
  ],
  ['white', '纯白', 'White', '#fff'],
  ['black', '深灰', 'Charcoal', '#252638'],
  ['green', '绿幕', 'Green', '#00ff00'],
  ['clear', '透明', 'Clear', 'transparent'],
]
function open(id: string) {
  panel.value = panel.value === id
    ? ''
    : id
}
useEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    panel.value = ''
    clean.value = false
  }
})
</script>

<template>
  <div class="studio" :class="{ clean, ready }" :data-bg="bg" :style="insets">
    <div v-if="bg === 'studio'" class="scenery" aria-hidden="true">
      <div class="orbit">
        <i v-for="i in 4" :key="i" />
      </div>
    </div>
    <slot />
    <div class="studio-controls">
      <div v-if="clean" class="hide-hint">
        {{ t('按 Esc 或轻点右上角恢复界面', 'Press Esc or tap the upper right to restore controls') }}
      </div>
      <div v-if="panel" class="veil" @click="panel = ''" />
      <header class="studio-head chrome">
        <div class="signature">
          <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="13" fill="currentColor" />
            <path d="m10 13 8 16 9-18" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
            <path fill="white" d="M29 18q1 6 6 6-5 1-6 6-1-5-6-6 5 0 6-6" />
          </svg>
          <strong>Vtuber</strong><span>Studio</span>
        </div>
        <nav class="modes" aria-label="Avatar">
          <a v-if="standalone" href="https://vtuber.yunyoujun.cn"><Box />VRM</a>
          <RouterLink v-else to="/" :class="{ selected: !live }"><Box />VRM</RouterLink>
          <RouterLink :to="standalone ? '/' : '/2d'" :class="{ selected: live }"><Layers />Live2D</RouterLink>
        </nav>
        <div class="utilities">
          <button :title="t('帮助', 'Help')" @click="open('help')">
            <CircleHelp />
          </button>
          <button :title="t('切换主题', 'Theme')" @click="dark = !dark">
            <Sun v-if="dark" /><Moon v-else />
          </button>
          <button v-if="isSupported" :title="t('切换全屏', 'Fullscreen')" @click="toggle()">
            <Shrink v-if="isFullscreen" /><Maximize v-else />
          </button>
        </div>
      </header>
      <div class="model-info chrome">
        <button v-if="$slots.models" class="model-name" :aria-expanded="panel === 'models'" @click="open('models')">
          <span>{{ name }}</span><ChevronDown />
        </button>
        <strong v-else class="model-name">{{ name }}</strong>
        <div class="signal" :class="{ pending: !ready, tracking: active }">
          <i />{{ error ? t('加载失败', 'Error') : !ready ? t('加载中', 'Loading') : active ? t('运行中', 'Active') : t('已就绪', 'Ready') }}
          <span>{{ fps }} FPS</span>
        </div>
      </div>
      <aside class="tools glass chrome">
        <button :title="t('放大', 'Zoom in')" @click="$emit('view', 1)">
          <Plus />
        </button>
        <button :title="t('重置视角', 'Reset view')" @click="$emit('view', 0)">
          <Focus />
        </button>
        <button :title="t('缩小', 'Zoom out')" @click="$emit('view', -1)">
          <Minus />
        </button>
        <hr>
        <button :title="t('舞台背景', 'Background')" :aria-expanded="panel === 'bg'" @click="open('bg')">
          <Palette />
        </button>
        <button :title="t('隐藏界面', 'Hide controls')" @click="clean = true; panel = ''">
          <EyeOff />
        </button>
      </aside>
      <button v-if="clean" class="restore glass" :title="t('显示界面', 'Show controls')" @click="clean = false">
        <Eye />
      </button>
      <Transition name="pop">
        <div v-if="!ready || error" class="notice glass" role="status">
          <template v-if="error">
            {{ error }}<button @click="$emit('retry')">
              {{ dismissible ? t('知道了', 'Dismiss') : t('重试', 'Retry') }}
            </button>
          </template>
          <template v-else>
            <LoaderCircle class="spinner" />{{ loading || t('正在加载角色…', 'Loading avatar…') }}
          </template>
        </div>
      </Transition>
      <div class="dock glass chrome">
        <slot name="motion" />
        <div class="divider" />
        <button :title="t('设置', 'Settings')" :aria-expanded="panel === 'settings'" @click="open('settings')">
          <Settings2 />
        </button>
      </div>
      <Transition name="pop">
        <section v-if="panel" :key="panel" class="popover glass" :class="panel">
          <button class="dismiss" :title="t('关闭', 'Close')" @click="panel = ''">
            <X />
          </button>
          <template v-if="panel === 'bg'">
            <h3>{{ t('舞台背景', 'Background') }}</h3>
            <div class="swatches">
              <button v-for="[id, zh, en, color] in backgrounds" :key="id" :aria-pressed="bg === id" @click="bg = id">
                <i :style="{ background: color }"><Check v-if="bg === id" /></i>{{ t(zh!, en!) }}
              </button>
            </div>
          </template>
          <template v-else-if="panel === 'settings'">
            <h3>{{ t('工作室设置', 'Studio settings') }}</h3>
            <slot name="settings" />
            <button class="row" @click="english = !english">
              <Languages aria-hidden="true" />{{ t('界面语言', 'Language') }}<b>{{ english ? 'English' : '简体中文' }}</b>
            </button>
          </template>
          <template v-else-if="panel === 'models'">
            <h3>{{ t('选择角色', 'Choose avatar') }}</h3>
            <slot name="models" :close="() => panel = ''" />
          </template>
          <template v-else>
            <h3>{{ t('快速上手', 'Quick start') }}</h3>
            <p>{{ live ? t('拖动角色调整位置，滚轮缩放。', 'Drag to move, scroll to zoom.') : t('拖动旋转视角，滚轮缩放。拖入 .vrm 文件切换角色。', 'Drag to rotate, scroll to zoom. Drop a .vrm avatar to switch.') }}</p>
            <p>{{ live ? t('开启摄像头实时面捕，或导入包含面部动作的 JSON。', 'Track your face or open a JSON clip with facial landmarks.') : t('开启身体捕捉后可以录制动作，也可从视频提取动作。导出的 JSON 可在两端回放。', 'Record from your camera or extract motion from a video. Replay the JSON in either mode.') }}</p>
            <a class="row" href="https://docs.vtuber.yunyoujun.cn/guide/extensions" target="_blank" rel="noopener">{{ t('使用指南', 'Guide') }} <Expand /></a>
            <a class="row" :href="standalone ? 'https://vtuber.yunyoujun.cn/privacy/' : '/privacy/'" target="_blank" rel="noopener">{{ t('隐私说明', 'Privacy') }} <Expand /></a>
            <a class="row" href="https://github.com/YunYouJun/vtuber" target="_blank" rel="noopener">GitHub <Expand /></a>
            <RouterLink v-if="!standalone" class="row" to="/about">{{ t('关于', 'About') }} Vtuber</RouterLink>
          </template>
        </section>
      </Transition>
    </div>
  </div>
</template>
