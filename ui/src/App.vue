<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'

const authStore = useAuthStore()
const settingsStore = useSettingsStore()

onMounted(() => {
  // 初始化主题和语言（读 localStorage 并应用到 html）
  settingsStore.init()
  // 有 token 自动恢复用户信息
  if (authStore.token) authStore.fetchMe()
})
</script>

<template>
  <RouterView />
</template>

<style scoped></style>
