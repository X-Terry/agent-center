<script setup lang="ts">
/**
 * 用户菜单弹出面板
 */
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { User, Shield, ShieldCheck, Settings, LogOut } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import ProfileModal from '@/components/common/ProfileModal.vue'
import SettingsModal from '@/components/common/SettingsModal.vue'
import { useI18n } from '@/i18n/useI18n'

defineProps<{ isCollapsed: boolean }>()

const router = useRouter()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { t } = useI18n()
const isOpen = ref(false)
const showProfile = ref(false)
const showSettings = ref(false)

const displayName = computed(() => authStore.user?.nickname || authStore.user?.username || '未登录')
const displayEmail = computed(() => authStore.user?.email || '')
const avatarText = computed(() => (authStore.user?.username || '?').slice(0, 2).toUpperCase())
const avatarUrl = computed(() => {
  const av = authStore.user?.avatar
  if (!av) return ''
  return av.startsWith('http') ? av : `http://localhost:3001${av}`
})

function openProfile() {
  isOpen.value = false
  showProfile.value = true
}
function openSettings() {
  isOpen.value = false
  showSettings.value = true
}
function openPermission() {
  isOpen.value = false
  router.push('/permissions')
}
function goToAdmin() {
  router.push('/admin')
  isOpen.value = false
}
function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>

<template>
  <div class="p-4 border-t border-white/10 space-y-2 relative">
    <!-- 个人中心弹窗 -->
    <ProfileModal :visible="showProfile" @close="showProfile = false" />
    <!-- 基础设置弹窗 -->
    <SettingsModal :visible="showSettings" @close="showSettings = false" />

    <!-- 遮罩 -->
    <Teleport to="body">
      <div v-if="isOpen" class="fixed inset-0 z-40" @click="isOpen = false" />
      <Transition
        enter-active-class="transition duration-200"
        enter-from-class="opacity-0 -translate-x-5 scale-95"
        leave-active-class="transition duration-150"
        leave-to-class="opacity-0 -translate-x-5 scale-95"
      >
        <div v-if="isOpen"
          class="fixed bottom-20 left-4 w-60 rounded-2xl border shadow-2xl z-50 overflow-hidden"
          :style="settingsStore.theme === 'light'
            ? 'background:rgba(244,240,250,0.98);border-color:rgba(155,130,185,0.22);box-shadow:0 12px 40px rgba(100,80,150,0.15)'
            : 'background:rgba(30,26,44,0.90);border-color:rgba(255,255,255,0.10);box-shadow:0 12px 40px rgba(0,0,0,0.4);backdrop-filter:blur(28px)'"
        >

          <!-- 用户信息头部 -->
          <div class="p-4 border-b border-white/10 bg-white/5">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" alt="头像" />
                <div v-else class="w-full h-full bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center text-white font-bold text-sm">{{ avatarText }}</div>
              </div>
              <div class="overflow-hidden">
                <p class="text-sm font-bold truncate">{{ displayName }}</p>
                <p class="text-[10px] text-white/40 truncate">{{ displayEmail }}</p>
              </div>
            </div>
          </div>

          <div class="p-2">
            <!-- 账号信息 → 打开 ProfileModal -->
            <button @click="openProfile" class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
              <User :size="18" class="text-[#9e8ab8]" /><span>{{ t.userMenu.profile }}</span>
            </button>
            <div class="h-px bg-white/10 my-2 mx-2" />
            <button class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all" @click="openSettings">
              <Settings :size="18" class="text-[#9e8ab8]" /><span>{{ t.userMenu.settings }}</span>
            </button>
            <button v-if="authStore.isAdmin" @click="goToAdmin" class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
              <Shield :size="18" class="text-[#9e8ab8]" /><span>{{ t.userMenu.adminPanel }}</span>
            </button>
            <button v-if="authStore.isAdmin" @click="openPermission" class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
              <ShieldCheck :size="18" class="text-[#9e8ab8]" /><span>权限管理</span>
            </button>
            <button @click="handleLogout" class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-400/5 rounded-xl transition-all">
              <LogOut :size="18" /><span>{{ t.userMenu.logout }}</span>
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 侧边栏底部触发按钮 -->
    <button
      @click="isOpen = !isOpen"
      :class="['w-full flex items-center gap-3 p-1.5 rounded-xl transition-all group relative border border-transparent hover:border-white/10',
        isOpen ? 'bg-white/10 border-white/10' : 'hover:bg-white/5']"
    >
      <div class="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 shadow-lg group-hover:scale-105 transition-transform">
        <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" alt="头像" />
        <div v-else class="w-full h-full bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center text-white text-sm font-bold">{{ avatarText }}</div>
      </div>
      <template v-if="!isCollapsed">
        <div class="text-left flex-1 overflow-hidden">
          <p class="text-xs font-bold text-white truncate">{{ displayName }}</p>
          <p class="text-[10px] text-white/40 truncate">{{ displayEmail }}</p>
        </div>
        <Settings :size="16" :class="['text-white/20 group-hover:text-[#9e8ab8] transition-colors', isOpen ? 'text-[#9e8ab8]' : '']" />
      </template>
    </button>
  </div>
</template>
