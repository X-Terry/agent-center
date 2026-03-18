<script setup lang="ts">
/**
 * 侧边导航栏组件
 */
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LayoutGrid, Bot, Zap } from 'lucide-vue-next'
import UserMenu from './UserMenu.vue'
import { useI18n } from '@/i18n/useI18n'

const route = useRoute()
const router = useRouter()
const isCollapsed = ref(false)

const { t } = useI18n()

const navItems = computed(() => [
  { path: '/plaza', icon: LayoutGrid, label: t.value.nav.plaza },
  { path: '/studio', icon: Bot, label: t.value.nav.studio },
  { path: '/capabilities', icon: Zap, label: t.value.nav.capabilities },
])

function navigate(path: string) {
  router.push(path)
}

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}
</script>

<template>
  <aside
    :class="[
      'glass-panel border-r border-white/10 flex flex-col z-20 relative transition-all duration-300',
      isCollapsed ? 'w-20' : 'w-64',
    ]"
  >
    <!-- Logo -->
    <div class="p-6 border-b border-white/10 flex items-center justify-between">
      <div v-if="!isCollapsed" class="flex items-center gap-2 font-bold text-xl overflow-hidden whitespace-nowrap">
        <img src="/logo.png" alt="Logo" class="w-8 h-8 flex-shrink-0 rounded-lg" />
        <span class="tracking-tighter ai-gradient-text">AI Agent Center</span>
      </div>
      <div v-else class="flex items-center justify-center w-full">
        <img src="/logo.png" alt="Logo" class="w-8 h-8 rounded-lg" />
      </div>
    </div>

    <!-- 导航菜单 -->
    <nav class="flex-1 p-4 space-y-2">
      <button
        v-for="item in navItems"
        :key="item.path"
        @click="navigate(item.path)"
        :class="[
          'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group relative',
          route.path === item.path
            ? 'bg-white/10 text-[#00D1FF] shadow-inner'
            : 'text-white/60 hover:bg-white/5 hover:text-white',
        ]"
      >
        <component :is="item.icon" :size="20" class="flex-shrink-0" />
        <span v-if="!isCollapsed" class="font-bold text-sm whitespace-nowrap">{{ item.label }}</span>
        <!-- 收起时的 Tooltip -->
        <div
          v-if="isCollapsed"
          class="absolute left-full ml-2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50"
        >
          {{ item.label }}
        </div>
      </button>
    </nav>

    <!-- 用户菜单 -->
    <UserMenu :is-collapsed="isCollapsed" />

    <!-- 折叠/展开按钮 -->
    <button
      @click="toggleCollapse"
      class="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-10 bg-[#00D1FF] text-[#0A0F1E] rounded-r-lg flex items-center justify-center shadow-lg shadow-blue-500/20 hover:w-8 transition-all z-50 group border border-white/10 border-l-0"
      :title="isCollapsed ? '展开菜单' : '收起菜单'"
    >
      <span class="text-xs font-bold">{{ isCollapsed ? '›' : '‹' }}</span>
    </button>
  </aside>
</template>
