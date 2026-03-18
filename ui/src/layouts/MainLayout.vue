<script setup lang="ts">
/**
 * 主布局组件
 * 包含侧边栏 + 顶栏 + 内容区 + 液态动效背景
 */
import { RouterView } from 'vue-router'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import LiquidBackground from '@/components/layout/LiquidBackground.vue'
</script>

<template>
  <div class="flex h-screen bg-transparent text-white font-sans overflow-hidden relative">
    <!-- 液态动效背景 -->
    <LiquidBackground />

    <!-- 侧边导航栏 -->
    <AppSidebar />

    <!-- 主内容区 -->
    <main class="flex-1 overflow-hidden flex flex-col relative">
      <!-- 顶栏 -->
      <AppHeader />

      <!-- 路由内容 -->
      <div class="flex-1 overflow-y-auto p-8 relative">
        <RouterView />
      </div>
    </main>
  </div>
</template>
