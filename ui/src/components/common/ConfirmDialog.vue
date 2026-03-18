<script setup lang="ts">
/**
 * 确认对话框组件
 */
import { Trash2 } from 'lucide-vue-next'

defineProps<{
  visible: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150"
      leave-to-class="opacity-0"
    >
      <div v-if="visible" class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-sm overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10">
          <div class="p-6 text-center space-y-4">
            <div class="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto">
              <Trash2 :size="32" />
            </div>
            <div>
              <h2 class="text-xl font-bold text-white">{{ title }}</h2>
              <p class="text-sm text-white/40 mt-2">{{ message }}</p>
            </div>
          </div>
          <div class="p-6 border-t border-white/10 flex gap-3">
            <button
              @click="emit('cancel')"
              class="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all"
            >
              {{ cancelText || '取消' }}
            </button>
            <button
              @click="emit('confirm')"
              class="flex-1 py-2.5 bg-red-500 text-white text-sm font-bold rounded-xl hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
            >
              {{ confirmText || '确定' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
