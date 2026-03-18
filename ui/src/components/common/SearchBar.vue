<script setup lang="ts">
/**
 * 搜索栏组件
 */
import { Search } from 'lucide-vue-next'

const model = defineModel<string>({ default: '' })

defineProps<{
  placeholder?: string
}>()
</script>

<template>
  <div class="relative w-full max-w-md group">
    <Search class="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-[#00D1FF] transition-colors" :size="18" />
    <input
      v-model="model"
      type="text"
      :placeholder="placeholder || '搜索...'"
      class="w-full pl-12 pr-6 py-2.5 bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-full text-sm focus:ring-2 focus:ring-[#00D1FF] focus:border-transparent outline-none text-white transition-all shadow-xl placeholder:text-white/20"
    />
  </div>
</template>
