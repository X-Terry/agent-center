<script setup lang="ts">
/**
 * 权限管理页面（仅管理员可访问）
 * 功能：用户列表 / 搜索筛选 / 设置管理员 / 重置密码
 */
import { ref, computed, onMounted } from 'vue'
import {
  ShieldCheck, Search, RefreshCw, Loader2, KeyRound, X, Check, ChevronDown
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { getUsersApi, updateUserRoleApi, adminResetPasswordApi } from '@/api/auth'

const authStore = useAuthStore()

// ── 用户列表 ─────────────────────────────────────────────────
const userList = ref<any[]>([])
const loading = ref(false)
const msg = ref<{ type: 'success' | 'error'; text: string } | null>(null)

// ── 搜索 & 筛选 ───────────────────────────────────────────────
const searchQuery = ref('')
const roleFilter = ref<'all' | 'admin' | 'user'>('all')

const filteredUsers = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return userList.value.filter(u => {
    const matchSearch = !q ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.nickname || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    const matchRole = roleFilter.value === 'all' || u.role === roleFilter.value
    return matchSearch && matchRole
  })
})

async function loadUsers() {
  loading.value = true
  msg.value = null
  try { userList.value = await getUsersApi() }
  catch (e: any) { msg.value = { type: 'error', text: e?.response?.data?.message ?? '加载失败' } }
  finally { loading.value = false }
}

onMounted(loadUsers)

// ── 切换角色 ─────────────────────────────────────────────────
const toggling = ref<Set<string>>(new Set())

async function toggleAdmin(u: any) {
  if (u.id === authStore.user?.id) return
  const newRole: 'admin' | 'user' = u.role === 'admin' ? 'user' : 'admin'
  toggling.value = new Set([...toggling.value, u.id])
  try {
    await updateUserRoleApi(u.id, newRole)
    u.role = newRole
    showMsg('success', `已将「${u.nickname || u.username}」设为${newRole === 'admin' ? '管理员' : '普通用户'}`)
  } catch (e: any) {
    showMsg('error', e?.response?.data?.message ?? '操作失败')
  } finally {
    const s = new Set(toggling.value); s.delete(u.id); toggling.value = s
  }
}

// ── 重置密码 ─────────────────────────────────────────────────
const resetTarget = ref<any>(null)     // 正在重置密码的用户
const resetPwd = ref('')
const resetLoading = ref(false)

function openReset(u: any) {
  resetTarget.value = u
  resetPwd.value = ''
}
function closeReset() { resetTarget.value = null; resetPwd.value = '' }

async function submitReset() {
  if (!resetTarget.value || resetPwd.value.length < 6) return
  resetLoading.value = true
  try {
    await adminResetPasswordApi(resetTarget.value.id, resetPwd.value)
    showMsg('success', `已重置「${resetTarget.value.nickname || resetTarget.value.username}」的密码`)
    closeReset()
  } catch (e: any) {
    showMsg('error', e?.response?.data?.message ?? '重置失败')
  } finally {
    resetLoading.value = false
  }
}

// ── 工具 ─────────────────────────────────────────────────────
function showMsg(type: 'success' | 'error', text: string) {
  msg.value = { type, text }
  setTimeout(() => { msg.value = null }, 3500)
}

const roleFilterOptions = [
  { value: 'all', label: '全部用户' },
  { value: 'admin', label: '管理员' },
  { value: 'user', label: '普通用户' },
]
</script>

<template>
  <div class="space-y-6">
    <!-- 页头 -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold flex items-center gap-3">
          <ShieldCheck :size="26" class="text-[#9e8ab8]" />
          权限管理
        </h2>
        <p class="text-sm text-white/40 mt-1">管理系统用户角色与访问权限</p>
      </div>
      <button @click="loadUsers" :disabled="loading"
        class="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white text-sm transition-all">
        <RefreshCw :size="15" :class="loading ? 'animate-spin text-[#9e8ab8]' : ''" />
        刷新
      </button>
    </div>

    <!-- 通知消息 -->
    <transition name="slide-down">
      <div v-if="msg"
        :class="['flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium',
          msg.type === 'success'
            ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'
            : 'bg-red-500/10 border border-red-500/25 text-red-400']">
        <component :is="msg.type === 'success' ? Check : X" :size="16" class="shrink-0" />
        {{ msg.text }}
      </div>
    </transition>

    <!-- 搜索 & 筛选栏 -->
    <div class="flex gap-3 flex-wrap">
      <!-- 搜索框 -->
      <div class="relative flex-1 min-w-[200px]">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-white/25" :size="16" />
        <input v-model="searchQuery" type="text" placeholder="搜索用户名、昵称、邮箱..."
          class="w-full pl-9 pr-4 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-sm text-white placeholder-white/25 focus:border-[#9e8ab8]/50 focus:outline-none transition-all" />
      </div>
      <!-- 角色筛选 -->
      <div class="relative">
        <select v-model="roleFilter"
          class="appearance-none pl-4 pr-9 py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-sm text-white/70 focus:border-[#9e8ab8]/50 focus:outline-none transition-all cursor-pointer select-themed">
          <option v-for="opt in roleFilterOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
        <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" :size="14" />
      </div>
    </div>

    <!-- 统计徽章 -->
    <div class="flex gap-3">
      <span class="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/40">
        全部 {{ userList.length }}
      </span>
      <span class="text-xs px-3 py-1.5 rounded-full bg-[#9e8ab8]/15 border border-[#9e8ab8]/30 text-[#c8a8e4]">
        管理员 {{ userList.filter(u => u.role === 'admin').length }}
      </span>
      <span class="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/40">
        普通用户 {{ userList.filter(u => u.role === 'user').length }}
      </span>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="py-16 flex flex-col items-center gap-3 text-white/30">
      <Loader2 :size="28" class="animate-spin" />
      <span class="text-sm">加载用户列表...</span>
    </div>

    <!-- 用户表格 -->
    <div v-else class="glass-card rounded-2xl overflow-hidden">
      <!-- 表头 -->
      <div class="grid grid-cols-[2fr_2fr_1fr_auto] gap-4 px-5 py-3 border-b border-white/5 text-[10px] font-bold uppercase tracking-widest text-white/25">
        <span>用户</span>
        <span>邮箱</span>
        <span>角色</span>
        <span class="text-right">操作</span>
      </div>

      <!-- 行 -->
      <div v-for="u in filteredUsers" :key="u.id"
        class="grid grid-cols-[2fr_2fr_1fr_auto] gap-4 items-center px-5 py-3.5 border-b border-white/[0.04] hover:bg-white/[0.02] transition-all last:border-0">

        <!-- 用户信息 -->
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-full bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {{ (u.nickname || u.username || '?').slice(0, 2).toUpperCase() }}
          </div>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-white/85 truncate">
              {{ u.nickname || u.username }}
              <span v-if="u.id === authStore.user?.id" class="ml-1 text-[10px] text-white/30">（你）</span>
            </p>
            <p class="text-[11px] text-white/30 truncate">@{{ u.username }}</p>
          </div>
        </div>

        <!-- 邮箱 -->
        <p class="text-sm text-white/40 truncate">{{ u.email }}</p>

        <!-- 角色 checkbox 切换 -->
        <label :class="['flex items-center gap-2 cursor-pointer select-none w-fit',
          u.id === authStore.user?.id ? 'opacity-50 cursor-not-allowed pointer-events-none' : '']"
          :title="u.id === authStore.user?.id ? '不能修改自己的角色' : (u.role === 'admin' ? '点击降为普通用户' : '点击升为管理员')">
          <!-- 自定义 checkbox -->
          <div class="relative w-5 h-5 shrink-0" @click="toggleAdmin(u)">
            <div :class="['w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all',
              u.role === 'admin' ? 'bg-[#9e8ab8] border-[#9e8ab8]' : 'border-white/25 bg-transparent hover:border-[#9e8ab8]/60']">
              <Loader2 v-if="toggling.has(u.id)" :size="11" class="text-white animate-spin" />
              <svg v-else-if="u.role === 'admin'" width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M1.5 5l2.5 2.5 4.5-5" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
          </div>
          <span :class="['text-xs font-medium',
            u.role === 'admin' ? 'text-[#c8a8e4]' : 'text-white/35']">
            {{ u.role === 'admin' ? '管理员' : '普通用户' }}
          </span>
        </label>

        <!-- 操作按钮 -->
        <div class="flex items-center justify-end">
          <button @click="openReset(u)"
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 text-white/40 hover:text-white hover:border-[#9e8ab8]/50 hover:bg-[#9e8ab8]/10 text-[11px] transition-all"
            title="重置密码">
            <KeyRound :size="12" /> 重置密码
          </button>
        </div>
      </div>

      <!-- 空态 -->
      <div v-if="!filteredUsers.length" class="py-14 text-center text-white/25 text-sm">
        {{ searchQuery || roleFilter !== 'all' ? '没有匹配的用户' : '暂无用户' }}
      </div>
    </div>

    <!-- 重置密码内联面板 -->
    <transition name="slide-down">
      <div v-if="resetTarget" class="glass-card rounded-2xl p-5 border border-[#9e8ab8]/20">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-bold flex items-center gap-2">
            <KeyRound :size="15" class="text-[#9e8ab8]" />
            重置「{{ resetTarget.nickname || resetTarget.username }}」的密码
          </h3>
          <button @click="closeReset" class="p-1 text-white/30 hover:text-white transition-all">
            <X :size="16" />
          </button>
        </div>
        <div class="flex gap-3">
          <input v-model="resetPwd" type="text" placeholder="输入新密码（至少 6 位）" maxlength="32"
            class="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-white/25 focus:border-[#9e8ab8]/50 focus:outline-none transition-all" />
          <button @click="submitReset" :disabled="resetPwd.length < 6 || resetLoading"
            :class="['flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all',
              resetPwd.length >= 6 && !resetLoading
                ? 'bg-[#9e8ab8] text-white hover:bg-[#b8a8cc]'
                : 'bg-white/5 text-white/25 cursor-not-allowed']">
            <Loader2 v-if="resetLoading" :size="14" class="animate-spin" />
            <Check v-else :size="14" />
            确认重置
          </button>
        </div>
        <p class="text-[11px] text-white/25 mt-2">重置后用户需使用新密码登录</p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.slide-down-enter-active, .slide-down-leave-active { transition: all 0.25s ease; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
