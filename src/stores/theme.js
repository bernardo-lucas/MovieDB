import { defineStore } from 'pinia'
import { ref } from 'vue'

function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
}

export const useThemeStore = defineStore('theme', () => {
  const stored = (() => {
    try { return localStorage.getItem('theme') } catch (e) { return null }
  })()

  const theme = ref(stored === 'dark' ? 'dark' : 'light')

  // Garante que o atributo do <html> reflita o estado inicial
  applyTheme(theme.value)

  function setTheme(value) {
    theme.value = value === 'dark' ? 'dark' : 'light'
    try { localStorage.setItem('theme', theme.value) } catch (e) { /* ignore */ }
    applyTheme(theme.value)
  }

  function toggle() {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme, setTheme, toggle }
})
