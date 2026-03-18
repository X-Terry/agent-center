<script setup lang="ts">
/**
 * 智能体列表行 - 广场页面用
 */
import { ChevronRight } from 'lucide-vue-next'
import IconRenderer from '@/components/common/IconRenderer.vue'
import type { Agent } from '@/types/agent'

defineProps<{
  agent: Agent
}>()

const emit = defineEmits<{
  select: [agent: Agent]
}>()
</script>

<template>
  <div
    class="glass-card p-4 rounded-2xl cursor-pointer group border border-white/5 hover:border-[#00D1FF]/30 flex items-center gap-6 transition-all duration-300 hover:translate-x-2"
    @click="emit('select', agent)"
  >
    <div class="p-3 bg-white/5 text-[#00D1FF] rounded-xl group-hover:bg-[#00D1FF] group-hover:text-[#0A0F1E] transition-all duration-300">
      <IconRenderer :name="agent.icon" :size="24" />
    </div>
    <div class="flex-1">
      <h4 class="text-base font-bold group-hover:text-[#00D1FF] transition-colors">{{ agent.name }}</h4>
    </div>
    <button class="p-2 bg-white/5 text-white/20 rounded-lg group-hover:bg-[#00D1FF] group-hover:text-[#0A0F1E] transition-all">
      <ChevronRight :size="16" />
    </button>
  </div>
</template>
