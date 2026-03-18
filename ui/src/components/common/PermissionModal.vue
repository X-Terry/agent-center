<script setup lang="ts">
/**
 * PermissionModal —— 权限管理弹窗（仅管理员）
 * 展示用户列表，勾选 = 管理员，取消勾选 = 普通用户
 */
import { ref, watch } from 'vue'
import { XCircle, ShieldCheck, RefreshCw, Loader2, Users } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { getUsersApi, updateUserRoleApi } from '@/api/auth'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const authStore = useAuthStore()

// ── 用户列表 & 加载 ─────────────────────────────────────────
const userList = ref<any[]>([])
const loading = ref(false)
const msg = ref<{ type: 'success' | 'error'; text: string } | null>(null)
// 正在切换角色的用户 id 集合（用于加载态）
const toggling = ref<Set<string>>(new Set())

async function loadUsers() {
  loading.value = true
  msg.value = null
  try {
    userList.value = await getUsersApi()
  } catch (e: any) {
    msg.value = { type: 'error', text: e?.response?.data?.message ?? '加载失败' }
  } finally {
    loading.value = false
  }
}

// 切换单个用户的管理员状态
async function toggleAdmin(u: any) {
  if (u.id === authStore.user?.id) return           // 不能改自己
  const newRole: 'admin' | 'user' = u.role === 'admin' ? 'user' : 'admin'
  toggling.value = new Set([...toggling.value, u.id])
  msg.value = null
  try {
    await updateUserRoleApi(u.id, newRole)
    u.role = newRole
    msg.value = {
      type: 'success',
      text: `已将「${u.nickname || u.username}」设为${newRole === 'admin' ? '管理员' : '普通用户'}`,
    }
  } catch (e: any) {
    msg.value = { type: 'error', text: e?.response?.data?.message ?? '操作失败' }
  } finally {
    const s = new Set(toggling.value)
    s.delete(u.id)
    toggling.value = s
  }
}

watch(() => props.visible, (v) => {
  if (v) { loadUsers(); msg.value = null }
})
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 scale-95"
      leave-active-class="transition duration-150" leave-to-class="opacity-0 scale-95">
      <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-md rounded-3xl shadow-2xl border border-white/10 overflow-hidden flex flex-col"
          style="max-height:80vh">

          <!-- 标题栏 -->
          <div class="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <h2 class="text-base font-bold text-white flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center">
                <ShieldCheck :size="14" class="text-white" />
              </div>
              权限管理
            </h2>
            <div class="flex items-center gap-2">
              <button @click="loadUsers" :disabled="loading"
                class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 text-white/50 hover:text-white text-xs transition-all">
                <RefreshCw :size="12" :class="loading ? 'animate-spin' : ''" /> 刷新
              </button>
              <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
                <XCircle :size="20" />
              </button>
            </div>
          </div>

          <!-- 说明 -->
          <div class="px-5 py-3 border-b border-white/10 shrink-0">
            <p class="text-xs text-white/35 flex items-center gap-1.5">
              <Users :size="12" />
              勾选用户即授予管理员权限（可访问后台管理），取消勾选降为普通用户
            </p>
          </div>

          <!-- 消息 -->
          <transition name="fade">
            <div v-if="msg" :class="['mx-5 mt-3 px-3 py-2 rounded-xl text-xs font-medium',
              msg.type === 'success'
                ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'
                : 'bg-red-500/10 border border-red-500/25 text-red-400']">
              {{ msg.text }}
            </div>
          </transition>

          <!-- 用户列表 -->
          <div class="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <!-- 加载中 -->
            <div v-if="loading" class="py-10 flex flex-col items-center gap-3 text-white/30">
              <Loader2 :size="24" class="animate-spin" />
              <span class="text-xs">加载用户列表...</span>
            </div>

            <!-- 列表 -->
            <div v-else class="space-y-2">
              <label v-for="u in userList" :key="u.id"
                :class="['flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all cursor-pointer select-none',
                  u.id === authStore.user?.id
                    ? 'opacity-60 cursor-not-allowed border-white/5 bg-white/[0.02]'
                    : u.role === 'admin'
                      ? 'bg-[#9e8ab8]/12 border-[#9e8ab8]/35 hover:bg-[#9e8ab8]/18'
                      : 'bg-white/[0.03] border-white/8 hover:bg-white/[0.06]']">
                <!-- 复选框 -->
                <div class="relative shrink-0">
                  <input
                    type="checkbox"
                    :checked="u.role === 'admin'"
                    :disabled="u.id === authStore.user?.id || toggling.has(u.id)"
                    @change="toggleAdmin(u)"
                    class="sr-only"
                  />
                  <div :class="['w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all',
                    u.role === 'admin'
                      ? 'bg-[#9e8ab8] border-[#9e8ab8]'
                      : 'bg-transparent border-white/25 hover:border-[#9e8ab8]/60']">
                    <Loader2 v-if="toggling.has(u.id)" :size="11" class="text-white animate-spin" />
                    <svg v-else-if="u.role === 'admin'" width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M1.5 5l2.5 2.5 4.5-5" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </div>
                </div>

                <!-- 头像 -->
                <div class="w-9 h-9 rounded-full bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {{ (u.nickname || u.username || '?').slice(0, 2).toUpperCase() }}
                </div>

                <!-- 信息 -->
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-semibold text-white/85 truncate">
                    {{ u.nickname || u.username }}
                    <span v-if="u.id === authStore.user?.id" class="ml-1 text-[10px] text-white/30 font-normal">（你）</span>
                  </p>
                  <p class="text-[11px] text-white/35 truncate">{{ u.email }}</p>
                </div>

                <!-- 角色徽章 -->
                <span :class="['text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0',
                  u.role === 'admin'
                    ? 'bg-[#9e8ab8]/25 text-[#c8a8e4]'
                    : 'bg-white/5 text-white/30']">
                  {{ u.role === 'admin' ? '管理员' : '普通用户' }}
                </span>
              </label>

              <p v-if="!userList.length" class="text-center text-white/25 text-xs py-8">暂无用户数据</p>
            </div>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
