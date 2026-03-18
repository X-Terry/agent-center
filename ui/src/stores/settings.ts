import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type Theme = 'dark' | 'light'
export type Language = 'zh' | 'en'

export const useSettingsStore = defineStore('settings', () => {
  const theme = ref<Theme>((localStorage.getItem('theme') as Theme) || 'dark')
  const language = ref<Language>((localStorage.getItem('language') as Language) || 'zh')

  // 应用主题到 html 元素
  function applyTheme(t: Theme) {
    document.documentElement.setAttribute('data-theme', t)
    localStorage.setItem('theme', t)
  }

  function setTheme(t: Theme) {
    theme.value = t
    applyTheme(t)
  }

  function setLanguage(l: Language) {
    language.value = l
    localStorage.setItem('language', l)
    document.documentElement.setAttribute('lang', l === 'zh' ? 'zh-CN' : 'en')
  }

  // 初始化时应用
  function init() {
    applyTheme(theme.value)
    document.documentElement.setAttribute('lang', language.value === 'zh' ? 'zh-CN' : 'en')
  }

  return { theme, language, setTheme, setLanguage, init }
})
