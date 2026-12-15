<script setup>
import { ref } from 'vue'
import { ArrowUpRight, LayoutGrid, List, Moon, Sun } from '@lucide/vue'
import { demos } from '../demos'
import WireKnot from '../components/WireKnot.vue'

const light = ref(localStorage.getItem('theme') === 'light')
const list = ref(localStorage.getItem('view') === 'list')
function toggleTheme() {
  light.value = !light.value
  localStorage.setItem('theme', light.value ? 'light' : 'dark')
}
function setView(asList) {
  list.value = asList
  localStorage.setItem('view', asList ? 'list' : 'grid')
}
const gl = document.createElement('canvas').getContext('webgl2')
const supported = Boolean(gl)
gl?.getExtension('WEBGL_lose_context')?.loseContext()
</script>

<template>
  <div class="gallery" :class="{ light }">
    <header>
      <div class="wrap bar">
        <RouterLink to="/" class="brand"><img src="/cube.svg" alt="" />Three.js Lab</RouterLink>
        <div class="status" :class="{ unavailable: !supported }">
          {{ supported ? 'WebGL 2.0' : 'WebGL 不可用' }}
        </div>
        <button class="theme" :aria-label="light ? '切换到深色模式' : '切换到浅色模式'" @click="toggleTheme">
          <Moon v-if="light" /><Sun v-else />
        </button>
      </div>
    </header>
    <main class="wrap">
      <section class="hero">
        <WireKnot />
        <div class="intro">
          <div class="eyebrow">PLAYGROUND</div>
          <h1>示例画廊<span>.</span></h1>
          <p>探索由 Three.js 构建的交互式 3D 场景</p>
        </div>
      </section>
      <div class="toolbar">
        <h2>全部示例</h2>
        <span class="count">{{ demos.length }}</span>
        <div class="switch">
          <button aria-label="网格视图" :aria-pressed="!list" @click="setView(false)"><LayoutGrid /></button>
          <button aria-label="列表视图" :aria-pressed="list" @click="setView(true)"><List /></button>
        </div>
      </div>
      <div class="cards" :class="{ list }">
        <RouterLink v-for="(demo, i) in demos" :key="demo.id" class="card" :to="'/' + demo.id">
          <div class="cover">
            <img :src="'/covers/' + demo.id + '.jpg'" alt="" />
            <span class="index">DEMO {{ String(i + 1).padStart(2, '0') }}</span>
          </div>
          <div class="info">
            <div>
              <h3><component :is="demo.icon" :style="{ color: demo.color }" />{{ demo.title }}</h3>
              <p>{{ demo.description }}</p>
            </div>
            <span class="open"><ArrowUpRight /></span>
          </div>
        </RouterLink>
      </div>
    </main>
  </div>
</template>
