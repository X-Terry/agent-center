<script setup lang="ts">
/**
 * 智能体网格卡片 - 广场页面用
 */
import { Plus } from 'lucide-vue-next'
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
    class="glass-card p-6 rounded-3xl cursor-pointer group border border-white/5 hover:border-[#00D1FF]/30 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02]"
    @click="emit('select', agent)"
  >
    <div class="flex items-start justify-between mb-6">
      <div class="p-4 bg-white/5 text-[#00D1FF] rounded-2xl group-hover:bg-[#00D1FF] group-hover:text-[#0A0F1E] transition-all duration-500 shadow-inner">
        <IconRenderer :name="agent.icon" :size="32" />
      </div>
      <button class="text-white/10 group-hover:text-[#00D1FF] transition-colors">
        <Plus :size="20" />
      </button>
    </div>
    <h4 class="text-xl font-bold mb-3 group-hover:text-[#00D1FF] transition-colors">{{ agent.name }}</h4>
    <p class="text-sm text-white/40 line-clamp-2 mb-6 leading-relaxed">{{ agent.description }}</p>
    <div class="flex flex-wrap gap-2 pt-4 border-t border-white/5">
      <span
        v-for="skillId in agent.skills"
        :key="skillId"
        class="text-[10px] font-bold px-2.5 py-1 bg-white/5 text-white/40 rounded-lg border border-white/5 group-hover:border-white/10 transition-colors uppercase tracking-widest"
      >
        {{ skillId }}
      </span>
    </div>
  </div>
</template>
