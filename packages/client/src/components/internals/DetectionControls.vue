<script setup lang="ts">
import { parseLipData } from 'vtuber/lip/parse'
import MotionControls from './MotionControls.vue'
import { useAppStore } from '~/stores/app'
import { useVtuberStore } from '~/stores/vtuber'

const app = useAppStore()

const vtbStore = useVtuberStore()

const loading = ref(false)

function initVRM() {
  if (vtbStore.instance) {
    loading.value = true
    vtbStore.instance.initVRM()
  }
}

watch(() => vtbStore.loadPercent, () => {
  if (vtbStore.loadPercent === 100)
    loading.value = false
})

async function playCustomAnimation() {
  const lipsData = await fetch('/data/english.json').then(res => res.json())
  const data = parseLipData(lipsData)

  const audio = new Audio('/audios/english.wav')
  audio.play()

  if (vtbStore.instance)
    vtbStore.instance.playCustomAnimation(data)
}
</script>

<template>
  <MotionControls />
  <IconButton :active="vtbStore.loadPercent === 100" title="加载人物模型" :disabled="loading" @click="initVRM">
    <i-ri-file-user-line :class="loading ? 'animate-spin' : ''" />
  </IconButton>
  <IconButton :active="app.showModelList" title="切换人物" @click="() => { app.toggleShowModelList() }">
    <i-ri-user-search-line />
  </IconButton>
  <VerticalDivider />
  <IconButton @click="playCustomAnimation">
    <!-- <i-ri-pause-line v-if="isActionPlaying" /> -->
    <i-ri-play-line />
  </IconButton>
</template>
