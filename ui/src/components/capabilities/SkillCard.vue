<script setup lang="ts">
/** 技能卡片 - 能力中心用 */
import { Zap } from 'lucide-vue-next'
import type { Skill } from '@/types/skill'

defineProps<{ skill: Skill }>()
</script>

<template>
  <div class="glass-card p-5 rounded-2xl group">
    <div class="flex items-start gap-4">
      <div class="p-4 bg-white/5 text-[#F59E0B] rounded-2xl group-hover:scale-110 transition-transform">
        <Zap :size="24" />
      </div>
      <div class="flex-1">
        <div class="flex items-center gap-2 mb-1">
          <h4 class="font-bold text-base">{{ skill.name }}</h4>
          <span v-if="skill.category" class="text-[10px] px-2 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded-full font-bold">{{ skill.category }}</span>
        </div>
        <p class="text-sm text-white/40 mb-4">{{ skill.description }}</p>
        <div class="flex items-center justify-end gap-2">
          <a v-if="skill.docUrl" :href="skill.docUrl" target="_blank" class="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all">文档</a>
          <button class="px-4 py-1.5 text-xs font-bold bg-[#00D1FF] text-[#0A0F1E] rounded-lg hover:bg-[#00B8E6] shadow-lg shadow-blue-500/20 transition-all">安装技能</button>
        </div>
      </div>
    </div>
  </div>
</template>
