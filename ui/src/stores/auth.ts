/**
 * Auth Store — 管理登录状态、token、用户信息
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { loginApi, getMeApi } from '@/api/auth'

export interface AuthUser {
  id: string
  username: string
  nickname?: string
  email: string
  role: string
  avatar?: string
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem('auth_token') ?? '')
  const user = ref<AuthUser | null>(null)

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')

  function setToken(t: string) {
    token.value = t
    localStorage.setItem('auth_token', t)
  }

  function setUser(u: AuthUser) {
    user.value = u
  }

  async function login(dto: { username: string; password: string; captchaId: string; captchaCode: string }) {
    const res = await loginApi(dto)
    setToken(res.token)
    setUser(res.user)
    return res
  }

  async function fetchMe() {
    if (!token.value) return
    try {
      const u = await getMeApi(token.value)
      setUser(u)
    } catch {
      logout()
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('auth_token')
  }

  return { token, user, isLoggedIn, isAdmin, login, fetchMe, logout, setToken, setUser }
})
