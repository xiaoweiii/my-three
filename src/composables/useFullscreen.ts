import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export function useFullscreen(target: Readonly<Ref<HTMLElement | null>>) {
  const canFullscreen = document.fullscreenEnabled
  const full = ref(false)

  function syncFullscreen() {
    full.value = document.fullscreenElement === target.value && target.value !== null
  }

  async function toggleFullscreen() {
    if (full.value) await document.exitFullscreen()
    else await target.value?.requestFullscreen()
  }

  onMounted(() => {
    syncFullscreen()
    document.addEventListener('fullscreenchange', syncFullscreen)
  })
  onUnmounted(() => document.removeEventListener('fullscreenchange', syncFullscreen))

  return { full, canFullscreen, toggleFullscreen }
}
