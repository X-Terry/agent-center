<script setup lang="ts">
/**
 * 聊天消息气泡组件
 */
import { User, Bot } from 'lucide-vue-next'
import type { Message } from '@/types/chat'

defineProps<{ message: Message }>()
</script>

<template>
  <!-- 分割线 -->
  <div v-if="message.role === 'divider'" class="flex items-center gap-4 py-4">
    <div class="h-px flex-1 bg-white/10" />
    <span class="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em]">新对话开始</span>
    <div class="h-px flex-1 bg-white/10" />
  </div>

  <!-- 消息气泡 -->
  <div v-else :class="['flex', message.role === 'user' ? 'justify-end' : 'justify-start']">
    <div :class="['max-w-[80%] flex gap-3', message.role === 'user' ? 'flex-row-reverse' : 'flex-row']">
      <div :class="['w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', message.role === 'user' ? 'bg-[#00D1FF]' : 'bg-white/10']">
        <User v-if="message.role === 'user'" :size="16" class="text-[#0A0F1E]" />
        <Bot v-else :size="16" class="text-[#00D1FF]" />
      </div>
      <div :class="['p-4 rounded-2xl text-sm', message.role === 'user' ? 'bg-[#00D1FF] text-[#0A0F1E] rounded-tr-none font-medium' : 'bg-white/5 text-white rounded-tl-none border border-white/5']">
        {{ message.text }}
      </div>
    </div>
  </div>
</template>
