<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { ArrowLeft, Pause, Play, RotateCcw, Maximize, Minimize, Orbit } from '@lucide/vue'
import type { Demo } from '../demos'
import { useFullscreen } from '../composables/useFullscreen'
import { useScenePlayer } from '../composables/useScenePlayer'
import { styles } from '../scenes/styles'

const props = defineProps<{ demo: Demo }>()
const viewer = useTemplateRef<HTMLElement>('viewer')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const { full, canFullscreen, toggleFullscreen } = useFullscreen(viewer)
const {
  actions,
  status,
  pad,
  actionError,
  busy,
  runAction,
  loading,
  error,
  paused,
  speed,
  style,
  switching,
  warning,
  setStyle,
  reset,
} = useScenePlayer(canvas, () => props.demo)
function pickAudio(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const action = actions.value.find((item) => item.audioFile)
  if (file && action) runAction(action, file)
  input.value = ''
}
function press(event: PointerEvent, code: string) {
  const button = event.currentTarget as HTMLElement
  button.setPointerCapture(event.pointerId)
  pad.value?.add(code)
}
const picker = useTemplateRef<HTMLInputElement>('picker')
</script>

<template>
  <main ref="viewer" class="viewer" :class="{ game: demo.game }">
    <canvas :key="demo.id" ref="canvas" :aria-label="demo.title" />
    <div class="top">
      <RouterLink :to="demo.game ? '/play' : '/'"
        ><ArrowLeft :size="18" /> {{ demo.game ? '返回 Play' : '返回画廊' }}</RouterLink
      >
      <strong>{{ demo.title }}</strong>
    </div>
    <div v-if="error" class="message">场景加载失败，请检查浏览器是否支持 WebGL 2.0 后刷新。</div>
    <div v-else-if="loading" class="message" role="status">
      {{ demo.styles && style.id === 'real' ? '正在加载模型与 HDR 环境光…' : '正在构建场景…' }}
    </div>
    <div v-if="switching || warning" class="notice" role="status">
      {{ warning ? '写实素材加载失败，已保留可用风格。点击「写实」重试。' : '正在加载场景…' }}
    </div>
    <div v-if="demo.styles && !loading && !error" role="group" aria-label="场景风格" class="styles">
      <button
        v-for="item in styles"
        :key="item.id"
        :disabled="switching"
        :aria-pressed="item.id === style.id"
        @click="setStyle(item)"
      >
        <i
          :style="{
            background: 'linear-gradient(135deg,' + item.accent + ' 50%,' + item.secondary + ' 50%)',
          }"
        ></i>
        {{ item.label }}
      </button>
    </div>
    <div v-if="actions.length" class="styles tools" role="group" aria-label="场景操作">
      <button
        v-for="item in actions"
        :key="item.label"
        :disabled="busy"
        :aria-label="item.label"
        :title="item.label"
        :aria-pressed="item.active?.()"
        :class="{ swatch: item.color }"
        @click="item.audioFile ? picker?.click() : runAction(item)"
      >
        <i v-if="item.color" :style="{ background: item.color }"></i
        ><template v-else>{{ item.label }}</template>
      </button>
      <input ref="picker" hidden type="file" accept="audio/*" @change="pickAudio" />
    </div>
    <div v-if="actionError" class="notice" role="alert">{{ actionError }}</div>
    <div v-if="pad" class="pad" :class="{ walking: demo.id === 'room' }">
      <button
        v-for="(icon, code) in { KeyA: '←', KeyD: '→', Space: '漂移', KeyS: '↓', KeyW: '↑' }"
        v-show="code !== 'Space' || demo.id === 'drive'"
        :key="code"
        @pointerdown="press($event, code)"
        @lostpointercapture="pad?.delete(code)"
      >
        {{ icon }}
      </button>
    </div>
    <div v-if="status" class="hud">{{ status }}</div>
    <div v-if="!loading && !error" class="controls">
      <div class="hint"><Orbit :size="16" /> {{ demo.hint ?? '拖动旋转 · 滚轮或双指缩放' }}</div>
      <div class="dock">
        <button :aria-label="paused ? '播放' : '暂停'" @click="paused = !paused" class="play">
          <Play v-if="paused" fill="currentColor" /><Pause v-else fill="currentColor" />
        </button>
        <button v-for="n of [0.5, 1, 2]" :key="n" :aria-pressed="speed === n" @click="speed = n">
          {{ n }}×
        </button>
        <span></span>
        <button @click="reset" title="重置视角" aria-label="重置视角"><RotateCcw /></button>
        <button v-if="canFullscreen" @click="toggleFullscreen" :aria-label="full ? '退出全屏' : '全屏'">
          <Minimize v-if="full" /><Maximize v-else />
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped src="../styles/viewer.css"></style>
