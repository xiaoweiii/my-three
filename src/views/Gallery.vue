<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, Gamepad2, Images, LayoutGrid, List, Moon, Play, Sun } from '@lucide/vue'
import { demos } from '../demos'
import WireGamepad from '../components/WireGamepad.vue'
import WireKnot from '../components/WireKnot.vue'
import { useGalleryPreferences } from '../composables/useGalleryPreferences'

const { light, list, toggleTheme, setView } = useGalleryPreferences()
const props = defineProps<{ play: boolean }>()
const visible = computed(() => demos.filter((demo) => Boolean(demo.game) === props.play))
const gl = document.createElement('canvas').getContext('webgl2')
const supported = Boolean(gl)
gl?.getExtension('WEBGL_lose_context')?.loseContext()
</script>

<template>
  <div class="gallery" :class="{ light, play }">
    <header>
      <div class="wrap bar">
        <RouterLink to="/" class="brand"><img src="/cube.svg" alt="" />Three.js Lab</RouterLink>
        <nav aria-label="主导航">
          <RouterLink to="/"><Images aria-hidden="true" />示例画廊</RouterLink>
          <RouterLink to="/play"><Gamepad2 aria-hidden="true" />互动 Play</RouterLink>
        </nav>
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
        <WireGamepad v-if="play" />
        <WireKnot v-else />
        <div class="intro">
          <div class="eyebrow">{{ play ? 'PLAY' : 'GALLERY' }}</div>
          <h1>{{ play ? '互动乐园' : '示例画廊' }}<span>.</span></h1>
          <p>{{ play ? '挑战魔方、驾驶超跑、建造小岛' : '探索由 Three.js 构建的 3D 场景' }}</p>
        </div>
      </section>
      <div class="toolbar">
        <h2>{{ play ? '全部玩法' : '全部示例' }}</h2>
        <span class="count">{{ visible.length }}</span>
        <div class="switch">
          <button aria-label="网格视图" :aria-pressed="!list" @click="setView(false)"><LayoutGrid /></button>
          <button aria-label="列表视图" :aria-pressed="list" @click="setView(true)"><List /></button>
        </div>
      </div>
      <div class="cards" :class="{ list }">
        <RouterLink v-for="(demo, i) in visible" :key="demo.id" class="card" :to="'/' + demo.id">
          <div class="cover">
            <img :src="'/covers/' + demo.id + '.jpg'" alt="" :loading="i < 3 ? 'eager' : 'lazy'" />
            <span class="index">{{ play ? 'PLAY' : 'DEMO' }} {{ String(i + 1).padStart(2, '0') }}</span>
          </div>
          <div class="info">
            <div>
              <h3><component :is="demo.icon" :style="{ color: demo.color }" />{{ demo.title }}</h3>
              <p>{{ demo.description }}</p>
            </div>
            <span class="open"><Play v-if="play" /><ArrowUpRight v-else /></span>
          </div>
        </RouterLink>
      </div>
    </main>
  </div>
</template>

<style scoped src="../styles/gallery.css"></style>
