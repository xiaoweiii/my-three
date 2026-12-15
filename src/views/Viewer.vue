<script setup>
import { ref, watch, onMounted } from 'vue'
import { ArrowLeft, Pause, Play, RotateCcw, Maximize, Minimize, Orbit } from '@lucide/vue'
import { styles } from '../scenes/styles'
import { mountScene } from '../scenes/player'

const props = defineProps({ demo: Object })
const canvas = ref(null)
const loading = ref(true)
const error = ref(false)
const paused = ref(false)
const speed = ref(1)
const full = ref(false)
const canFullscreen = document.fullscreenEnabled
const style = ref(styles.find((s) => s.id === localStorage.getItem('scene-style')) ?? styles[0])
const switching = ref(false)
const warning = ref(false)
let player

async function setStyle(next) {
  if (switching.value || style.value.id === next.id) return
  const current = player
  switching.value = true
  warning.value = false
  try {
    await current.setStyle(next)
    if (current !== player) return
    style.value = next
    localStorage.setItem('scene-style', next.id)
  } catch (err) {
    console.error(err)
    if (current === player) warning.value = true
  } finally {
    if (current === player) switching.value = false
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else canvas.value.parentElement.requestFullscreen()
}

onMounted(() => {
  watch(
    () => props.demo.id,
    async (_, prev, onCleanup) => {
      loading.value = true
      error.value = paused.value = switching.value = warning.value = false
      speed.value = 1
      let disposed = false
      const syncFullscreen = () => {
        full.value = Boolean(document.fullscreenElement)
      }
      document.addEventListener('fullscreenchange', syncFullscreen)
      onCleanup(() => {
        disposed = true
        document.removeEventListener('fullscreenchange', syncFullscreen)
        player?.dispose()
        player = null
      })
      try {
        const { createScene } = await props.demo.load()
        if (disposed) return
        player = mountScene(canvas.value, createScene, () => (paused.value ? 0 : speed.value), props.demo.id)
        try {
          await player.setStyle(style.value)
        } catch (err) {
          if (disposed || style.value.id !== 'real') throw err
          console.error(err)
          warning.value = true
          style.value = styles.find((s) => s.id === 'metal')
          await player.setStyle(style.value)
        }
      } catch (err) {
        console.error(err)
        if (!disposed) error.value = true
      } finally {
        if (!disposed) loading.value = false
      }
    },
    { immediate: true, flush: 'post' },
  )
})
</script>

<template>
  <main class="viewer">
    <canvas :key="demo.id" ref="canvas" :aria-label="demo.title" />
    <div class="top">
      <RouterLink to="/"><ArrowLeft :size="18" /> 返回画廊</RouterLink>
      <strong>{{ demo.title }}</strong>
    </div>
    <div v-if="error" class="message">场景加载失败，请检查浏览器是否支持 WebGL 2.0 后刷新。</div>
    <div v-else-if="loading" class="message" role="status">
      {{ style.id === 'real' ? '正在加载模型与 HDR 环境光…' : '正在构建场景…' }}
    </div>
    <div v-if="switching || warning" class="notice" role="status">
      {{ warning ? '写实素材加载失败，已保留可用风格。点击「写实」重试。' : '正在加载场景…' }}
    </div>
    <div v-if="!loading && !error" role="group" aria-label="场景风格" class="styles">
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
    <div v-if="!loading && !error" class="controls">
      <div class="hint"><Orbit :size="16" /> 拖动旋转 · 滚轮或双指缩放</div>
      <div class="dock">
        <button :aria-label="paused ? '播放' : '暂停'" @click="paused = !paused" class="play">
          <Play v-if="paused" fill="currentColor" /><Pause v-else fill="currentColor" />
        </button>
        <button v-for="n of [0.5, 1, 2]" :key="n" :aria-pressed="speed === n" @click="speed = n">
          {{ n }}×
        </button>
        <span></span>
        <button @click="player.reset()" title="重置视角" aria-label="重置视角"><RotateCcw /></button>
        <button v-if="canFullscreen" @click="toggleFullscreen" :aria-label="full ? '退出全屏' : '全屏'">
          <Minimize v-if="full" /><Maximize v-else />
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.viewer {
  position: fixed;
  inset: 0;
  background: #11121c;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
.top,
.dock,
.hint,
a {
  display: flex;
  align-items: center;
}
.top,
.dock {
  background: #0e1020cc;
  backdrop-filter: blur(16px);
  border: 1px solid #ffffff30;
  border-radius: 16px;
  box-shadow: 0 4px 23px #0002;
}
.top {
  position: absolute;
  top: 22px;
  left: 22px;
  padding: 13px 18px;
  gap: 16px;
}
strong {
  border-left: 1px solid #ffffff40;
  padding-left: 16px;
  font-size: 16px;
}
a,
.hint {
  gap: 7px;
  font-size: 14px;
}
a:hover {
  color: #c9baff;
}
.controls,
.message {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: max(26px, env(safe-area-inset-bottom));
}
.message {
  bottom: 50%;
  width: min(85%, 460px);
  text-align: center;
}
.hint {
  justify-content: center;
  text-shadow:
    0 1px 4px #000,
    0 1px 10px #000;
  margin-bottom: 13px;
  font-size: 13px;
  pointer-events: none;
}
.dock {
  gap: 4px;
  padding: 9px;
}
button {
  width: 40px;
  height: 38px;
  border-radius: 10px;
  font-size: 14px;
}
button:hover {
  background: #ffffff20;
}
button[aria-pressed='true'] {
  background: #a58bff40;
  color: #d6caff;
}
.play {
  background: #815cf2;
  margin-right: 4px;
}
.play:hover {
  background: #997aff;
}
span {
  height: 20px;
  width: 1px;
  background: #ffffff40;
  margin-inline: 5px;
}
.styles {
  position: absolute;
  top: 22px;
  right: 22px;
  display: flex;
  gap: 2px;
  padding: 6px;
  border: 1px solid #ffffff30;
  border-radius: 16px;
  background: #0e1020cc;
  backdrop-filter: blur(16px);
}
.styles button {
  width: auto;
  padding: 0 13px;
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
}
.styles i {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px #fff4;
}
.styles button[aria-pressed='true'] {
  color: white;
  background: #ffffff26;
}
@media (max-width: 720px) {
  .top {
    left: 14px;
    top: 14px;
    padding: 10px 14px;
  }
  .styles {
    right: auto;
    top: 70px;
    left: 14px;
    padding: 4px;
    border-radius: 13px;
  }
  .styles button {
    padding: 0 10px;
    height: 32px;
  }
}
.notice {
  position: absolute;
  bottom: 145px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 13px;
  padding: 10px 15px;
  border-radius: 12px;
  background: #0e1020de;
  width: max-content;
  max-width: 90%;
}
@media (max-width: 390px) {
  .styles button {
    padding: 0 7px;
    gap: 5px;
  }
}
</style>
