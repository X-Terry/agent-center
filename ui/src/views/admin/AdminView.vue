<script setup lang="ts">
/**
 * 后台管理页面（开发者 / 管理员）
 * - MCP 服务管理：开发者维护，供技能调用
 * - 模型连接管理：管理员配置底层 LLM 节点
 * - 技能管理已移至「能力中心」，由业务用户自主维护
 */
import { Shield, Globe, Cpu } from 'lucide-vue-next'
import McpManagement from '@/components/admin/McpManagement.vue'
import ModelManagement from '@/components/admin/ModelManagement.vue'
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden">
    <div class="flex items-center justify-between mb-6 shrink-0">
      <div>
        <h3 class="text-xl font-bold flex items-center gap-2">
          <Shield :size="20" class="text-[#00D1FF]" />
          后台管理
        </h3>
        <p class="text-[10px] text-white/40 mt-1 uppercase tracking-widest">开发者 / 管理员专区 · 技能管理请前往「能力中心」</p>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto space-y-8 custom-scrollbar pr-4">
      <!-- MCP 服务管理（开发者维护，服务于技能） -->
      <McpManagement />

      <!-- 模型连接管理（管理员配置 LLM 节点） -->
      <ModelManagement />
    </div>
  </div>
</template>
