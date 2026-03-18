<script setup lang="ts">
/** 消息输入框 */
import { ref } from 'vue'
import { Send } from 'lucide-vue-next'

defineProps<{ disabled?: boolean }>()
const emit = defineEmits<{ send: [text: string] }>()

const input = ref('')

function handleSend() {
  if (!input.value.trim()) return
  emit('send', input.value)
  input.value = ''
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSend()
  }
}
</script>

<template>
  <div class="p-4 border-t border-white/10">
    <div class="relative">
      <textarea
        v-model="input"
        @keydown="handleKeydown"
        placeholder="输入消息..."
        class="w-full px-4 py-2.5 pr-12 bg-white/5 border border-white/10 rounded-xl text-sm leading-normal focus:ring-2 focus:ring-[#00D1FF] outline-none resize-none min-h-[42px] max-h-[150px] text-white"
        rows="1"
      />
      <button
        @click="handleSend"
        :disabled="!input.trim() || disabled"
        class="absolute right-3 bottom-2 p-2 bg-[#00D1FF] text-[#0A0F1E] rounded-lg hover:bg-[#00B8E6] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-500/20"
      >
        <Send :size="16" />
      </button>
    </div>
  </div>
</template>
