import { createStore } from 'vuex'

const VALID_THEMES = ['light', 'dark', 'system']

export function resolveEffectiveTheme(theme) {
  if (theme === 'system') {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }
  return theme === 'dark' ? 'dark' : 'light'
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return
  const effective = resolveEffectiveTheme(theme)
  if (effective === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
}

const storedTheme = typeof window !== 'undefined' ? localStorage.getItem('theme') : null
const initialTheme = VALID_THEMES.includes(storedTheme) ? storedTheme : 'system'
applyTheme(initialTheme)

export default createStore({
  state: {
    sidebarVisible: typeof window !== 'undefined'
      ? (localStorage.getItem('sidebarVisible') === null
        ? true
        : localStorage.getItem('sidebarVisible') === 'true')
      : true,
    theme: initialTheme,
  },
  mutations: {
    toggleSidebar(state) {
      state.sidebarVisible = !state.sidebarVisible
      if (typeof window !== 'undefined') localStorage.setItem('sidebarVisible', String(state.sidebarVisible))
    },
    updateSidebarVisible(state, value) {
      state.sidebarVisible = value
      if (typeof window !== 'undefined') localStorage.setItem('sidebarVisible', String(state.sidebarVisible))
    },
    toggleTheme(state) {
      state.theme = resolveEffectiveTheme(state.theme) === 'dark' ? 'light' : 'dark'
      if (typeof window !== 'undefined') localStorage.setItem('theme', state.theme)
      applyTheme(state.theme)
    },
    setTheme(state, value) {
      const nextTheme = VALID_THEMES.includes(value) ? value : 'system'
      state.theme = nextTheme
      if (typeof window !== 'undefined') localStorage.setItem('theme', state.theme)
      applyTheme(state.theme)
    },
  },
  actions: {},
  modules: {},
})
