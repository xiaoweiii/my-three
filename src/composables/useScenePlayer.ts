import { ref, shallowRef, watch, type Ref } from 'vue'
import type { SceneAction } from '../scenes/types'
import type { Demo } from '../demos'
import { mountScene } from '../scenes/player'
import { defaultStyle, fallbackStyle, styles, type SceneStyle } from '../scenes/styles'

export function useScenePlayer(canvas: Readonly<Ref<HTMLCanvasElement | null>>, getDemo: () => Demo) {
  const status = ref('')
  const pad = shallowRef<Set<string>>()
  const actions = shallowRef<SceneAction[]>([])
  const actionError = ref('')
  const busy = ref(false)
  const loading = ref(true)
  const error = ref(false)
  const paused = ref(false)
  const speed = ref(1)
  const switching = ref(false)
  const warning = ref(false)
  const savedStyle = localStorage.getItem('scene-style')
  const style = shallowRef<SceneStyle>(styles.find((s) => s.id === savedStyle) ?? defaultStyle)
  let player: ReturnType<typeof mountScene> | undefined

  async function runAction(action: SceneAction, file?: File) {
    if (!player || busy.value) return
    const current = player
    busy.value = true
    actionError.value = ''
    try {
      await action.run(file)
      if (player !== current) return
      if (action.resume) paused.value = false
      actions.value = [...actions.value]
      current.invalidate()
    } catch (err) {
      if (player === current)
        actionError.value = action.audioFile
          ? '音频读取失败，请换一个浏览器支持的音频文件。'
          : '操作失败，请重试。'
      console.error(err)
    } finally {
      if (player === current) busy.value = false
    }
  }

  async function setStyle(next: SceneStyle) {
    if (!player || switching.value || style.value.id === next.id) return
    const current = player
    switching.value = true
    warning.value = false
    try {
      await current.setStyle(next)
      if (current !== player) return
      style.value = next
      localStorage.setItem('scene-style', next.id)
    } catch (err) {
      if (current !== player) return
      console.error(err)
      warning.value = true
    } finally {
      if (current === player) switching.value = false
    }
  }

  // 路由可能复用 Viewer。等新 canvas 挂载后再创建渲染器，忽略上一次异步加载的结果。
  watch(
    [canvas, getDemo],
    async ([element, demo], _, onCleanup) => {
      if (!element) return
      status.value = ''
      pad.value = undefined
      actions.value = []
      actionError.value = ''
      busy.value = false
      loading.value = true
      error.value = paused.value = switching.value = warning.value = false
      speed.value = 1
      let disposed = false
      onCleanup(() => {
        disposed = true
        player?.dispose()
        player = undefined
      })
      try {
        const { createScene } = await demo.load()
        if (disposed) return
        player = mountScene(
          element,
          createScene,
          () => (paused.value ? 0 : speed.value),
          (text, keys) => {
            status.value = text
            pad.value = keys
          },
        )
        try {
          const items = await player.setStyle(style.value)
          if (!disposed) actions.value = items ?? []
        } catch (err) {
          if (disposed || !demo.styles || style.value.id !== 'real') throw err
          console.error(err)
          warning.value = true
          style.value = fallbackStyle
          await player.setStyle(fallbackStyle)
        }
      } catch (err) {
        if (disposed) return
        console.error(err)
        error.value = true
      } finally {
        if (!disposed) loading.value = false
      }
    },
    { flush: 'post' },
  )

  function reset() {
    player?.reset()
  }

  return {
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
  }
}
