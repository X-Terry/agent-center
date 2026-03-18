<script setup lang="ts">
/** 打字中指示器 */
import { Bot } from 'lucide-vue-next'
</script>

<template>
  <div class="flex justify-start">
    <div class="flex gap-3">
      <div class="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
        <Bot :size="16" class="text-[#00D1FF]" />
      </div>
      <div class="p-4 bg-white/5 rounded-2xl rounded-tl-none flex gap-1 border border-white/5">
        <span class="w-1.5 h-1.5 bg-white/40 rounded-full animate-pulse" />
        <span class="w-1.5 h-1.5 bg-white/40 rounded-full animate-pulse" style="animation-delay: 200ms" />
        <span class="w-1.5 h-1.5 bg-white/40 rounded-full animate-pulse" style="animation-delay: 400ms" />
      </div>
    </div>
  </div>
</template>
