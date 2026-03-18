<script setup lang="ts">
/** MCP 服务卡片 - 能力中心用 */
import { Database } from 'lucide-vue-next'
import type { McpService } from '@/types/mcp'

defineProps<{ mcp: McpService }>()
</script>

<template>
  <div class="glass-card p-5 rounded-2xl group">
    <div class="flex items-start gap-4">
      <div :class="['p-4 bg-white/5 rounded-2xl group-hover:scale-110 transition-transform', mcp.status === 'online' ? 'text-[#8B5CF6]' : 'text-white/20']">
        <Database :size="24" />
      </div>
      <div class="flex-1">
        <div class="flex items-center gap-2 mb-1">
          <h4 class="font-bold text-base">{{ mcp.name }}</h4>
          <span v-if="mcp.connectionType" class="text-[10px] px-2 py-0.5 bg-[#8B5CF6]/10 text-[#8B5CF6] rounded-full font-bold">{{ mcp.connectionType }}</span>
          <span :class="['w-2 h-2 rounded-full', mcp.status === 'online' ? 'bg-[#10B981] animate-pulse' : 'bg-[#FF2E63]']" />
        </div>
        <p class="text-sm text-white/40 mb-4">{{ mcp.description }}</p>
        <div class="flex items-center justify-between">
          <div class="flex gap-3">
            <button class="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all uppercase tracking-widest">Config</button>
            <button class="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all uppercase tracking-widest">Logs</button>
          </div>
          <button class="px-4 py-1.5 text-xs font-bold bg-[#00D1FF] text-[#0A0F1E] rounded-lg hover:bg-[#00B8E6] shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest">Test</button>
        </div>
      </div>
    </div>
  </div>
</template>
