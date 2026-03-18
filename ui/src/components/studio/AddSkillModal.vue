<script setup lang="ts">
/** 添加技能模态框（骨架） */
import { XCircle, Zap, Globe } from 'lucide-vue-next'

defineProps<{ visible: boolean; agentName?: string }>()
const emit = defineEmits<{ close: []; save: [] }>()
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0" leave-active-class="transition duration-150" leave-to-class="opacity-0">
      <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10">
          <div class="p-6 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 class="text-2xl font-bold ai-gradient-text">扩展智能体能力</h2>
              <p class="text-xs text-white/40 mt-1">为 {{ agentName }} 添加新的技能和数据连接器</p>
            </div>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="24" />
            </button>
          </div>
          <div class="p-8 overflow-y-auto space-y-8 custom-scrollbar">
            <p class="text-white/40 text-center py-4">技能和 MCP 选择器待实现</p>
          </div>
          <div class="p-6 border-t border-white/10 flex gap-4">
            <button @click="emit('close')" class="flex-1 py-3 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 transition-all">取消</button>
            <button @click="emit('save')" class="flex-1 py-3 bg-[#00D1FF] text-[#0A0F1E] font-bold rounded-xl hover:bg-[#00B8E6] transition-all shadow-lg shadow-blue-500/20">保存配置</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
