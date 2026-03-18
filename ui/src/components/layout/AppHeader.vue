<script setup lang="ts">
/**
 * 顶栏组件
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/i18n/useI18n'

const route = useRoute()

const { t } = useI18n()

const pageTitle = computed(() => {
  const map: Record<string, string> = {
    '/plaza':        t.value.pages.plaza,
    '/studio':       t.value.pages.studio,
    '/capabilities': t.value.pages.capabilities,
    '/admin':        t.value.pages.admin,
  }
  return map[route.path] || ''
})
</script>

<template>
  <header class="h-16 glass-panel border-b border-white/10 flex items-center justify-between px-8 z-10">
    <div class="flex items-center gap-4">
      <h2 class="text-lg font-bold">{{ pageTitle }}</h2>
    </div>
  </header>
</template>
