/**
 * 用户状态管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@/types/user'

export const useUserStore = defineStore('user', () => {
    const user = ref<User | null>(null)
    const token = ref<string | null>(null)

    const isLoggedIn = computed(() => !!user.value)
    const isAdmin = computed(() => user.value?.role === 'admin')

    function setUser(userData: User, authToken: string) {
        user.value = userData
        token.value = authToken
    }

    function clearUser() {
        user.value = null
        token.value = null
    }

    return { user, token, isLoggedIn, isAdmin, setUser, clearUser }
})
