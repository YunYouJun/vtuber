<script setup lang="ts">
import { VueAboutMe } from 'vue-about-me'
import pkg from '~/../../../package.json'

import { isDark } from '~/composables'
import 'vue-about-me/style.css'

const copyright = {
  name: 'Vtuber',
  repo: 'vtuber',
  author: pkg.author.name,
  link: 'https://sponsors.yunyoujun.cn',
}
</script>

<template>
  <hr class="m-2">
  <VueAboutMe :copyright="copyright" :is-dark="isDark" />
</template>
