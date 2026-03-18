<script setup lang="ts">
/** 历史智能体侧栏 */
import { History, Plus } from 'lucide-vue-next'
import IconRenderer from '@/components/common/IconRenderer.vue'
import type { Agent } from '@/types/agent'

defineProps<{ agents: Agent[]; selectedId?: string }>()
const emit = defineEmits<{ select: [agent: Agent]; goPlaza: [] }>()
</script>

<template>
  <div class="w-16 flex flex-col gap-4 py-4 items-center glass-panel rounded-2xl border border-white/10">
    <div class="p-2 text-white/20"><History :size="20" /></div>
    <div class="flex-1 overflow-y-auto overflow-x-hidden w-full flex flex-col items-center gap-4 px-2 custom-scrollbar">
      <button
        v-for="agent in agents" :key="agent.id"
        @click="emit('select', agent)"
        :class="[
          'w-10 h-10 rounded-xl flex items-center justify-center transition-all relative group',
          selectedId === agent.id ? 'bg-[#00D1FF] text-[#0A0F1E] shadow-lg shadow-blue-500/20' : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white',
        ]"
      >
        <IconRenderer :name="agent.icon" :size="20" />
        <div class="absolute left-full ml-3 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
          {{ agent.name }}
        </div>
      </button>
    </div>
    <button @click="emit('goPlaza')" class="w-10 h-10 rounded-xl bg-white/5 text-white/40 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all">
      <Plus :size="20" />
    </button>
  </div>
</template>
