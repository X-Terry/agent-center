<script setup lang="ts">
/** 智能体配置面板（骨架） */
import { Settings, Plus, CheckCircle2, Globe } from 'lucide-vue-next'
import type { Agent } from '@/types/agent'

defineProps<{ agent: Agent | null }>()
</script>

<template>
  <div class="p-6 overflow-y-auto flex-1">
    <h3 class="font-bold mb-6 flex items-center gap-2">
      <Settings :size="18" class="text-[#00D1FF]" />
      配置详情
    </h3>
    <div v-if="agent" class="space-y-6">
      <div>
        <label class="text-[10px] font-bold text-white/40 uppercase tracking-wider">智能体名称</label>
        <input type="text" :value="agent.name" readonly class="w-full mt-1 p-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white" />
      </div>
      <div>
        <label class="text-[10px] font-bold text-white/40 uppercase tracking-wider">系统指令 (System Prompt)</label>
        <textarea :value="agent.instructions" readonly class="w-full mt-1 p-2 bg-white/5 border border-white/10 rounded-lg text-xs h-32 resize-none text-white" />
      </div>
    </div>
    <div v-else class="text-center py-12 opacity-30">
      <Settings :size="48" class="mx-auto mb-4" />
      <p class="text-sm">暂无配置</p>
    </div>
  </div>
</template>
