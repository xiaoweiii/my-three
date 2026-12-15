import { ref } from 'vue'

export function useGalleryPreferences() {
  const light = ref(localStorage.getItem('theme') === 'light')
  const list = ref(localStorage.getItem('view') === 'list')

  function toggleTheme() {
    light.value = !light.value
    localStorage.setItem('theme', light.value ? 'light' : 'dark')
  }

  function setView(asList: boolean) {
    list.value = asList
    localStorage.setItem('view', asList ? 'list' : 'grid')
  }

  return { light, list, toggleTheme, setView }
}
