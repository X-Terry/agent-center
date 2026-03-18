<script setup lang="ts">
/** 模型表单弹窗（含「测试连接」按钮） */
import { XCircle, Cpu, Wifi, WifiOff, Loader } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import axios from 'axios'

const props = defineProps<{
  visible: boolean
  editing?: boolean
  initialData?: any
  saving?: boolean
}>()
const emit = defineEmits<{ close: []; save: [data: any] }>()

const defaultForm = () => ({
  name: '',
  modelId: '',
  protocol: 'OpenAI',
  baseUrl: '',
  apiKey: '',
  maxTokens: null as number | null,
})
const form = ref(defaultForm())

watch(() => props.visible, (val) => {
  if (val) {
    const d = props.initialData
    form.value = d ? {
      name: d.name ?? '',
      modelId: d.modelId ?? '',
      protocol: d.protocol ?? 'OpenAI',
      baseUrl: d.baseUrl ?? '',
      apiKey: d.apiKey ?? '',
      maxTokens: d.maxTokens ?? null,
    } : defaultForm()
    testResult.value = null
  }
})


// ── 测试连接 ────────────────────────────────────────────────────
type TestState = 'idle' | 'testing' | 'success' | 'error'
const testState = ref<TestState>('idle')
const testResult = ref<{ success: boolean; message: string; models?: string[] } | null>(null)

async function handleTest() {
  if (!form.value.baseUrl) return
  testState.value = 'testing'
  testResult.value = null
  try {
    const { data } = await axios.post('/api/models/test', {
      protocol: form.value.protocol,
      baseUrl: form.value.baseUrl,
      apiKey: form.value.apiKey || undefined,
      modelId: form.value.modelId || undefined,
    })
    testResult.value = data
    testState.value = data.success ? 'success' : 'error'
  } catch (err: any) {
    testResult.value = { success: false, message: err?.response?.data?.message || '请求失败，请检查后端服务' }
    testState.value = 'error'
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200"
      enter-from-class="opacity-0 scale-95"
      leave-active-class="transition duration-150"
      leave-to-class="opacity-0 scale-95"
    >
      <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-lg h-[660px] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10">

          <!-- 标题 -->
          <div class="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <h2 class="text-lg font-bold text-[#10B981] flex items-center gap-2">
              <Cpu :size="20" /> {{ editing ? '编辑模型' : '新增模型' }}
            </h2>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="20" />
            </button>
          </div>

          <!-- 表单 -->
          <div class="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">

            <!-- 名称 + 协议 -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">连接名称 *</label>
                <input v-model="form.name" type="text" placeholder="例如：Qwen3-VL 生产"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all" />
              </div>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">协议</label>
                <select v-model="form.protocol"
                  class="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all appearance-none">
                  <option value="OpenAI">OpenAI</option>
                  <option value="Ollama">Ollama</option>
                </select>
              </div>
            </div>

            <!-- 模型标识 -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">模型标识（Model ID）</label>
              <input v-model="form.modelId" type="text" placeholder="例如：qwen3-vl-235b"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all font-mono" />
            </div>

            <!-- Base URL + 测试按钮 -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">Base URL *</label>
              <div class="flex gap-2">
                <input v-model="form.baseUrl" type="url" placeholder="http://gpu-n1.example.com:18000/v1"
                  class="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all font-mono" />
                <!-- 测试连接按钮 -->
                <button
                  @click="handleTest"
                  :disabled="!form.baseUrl || testState === 'testing'"
                  :class="[
                    'shrink-0 flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all',
                    testState === 'success' ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]' :
                    testState === 'error'   ? 'border-red-400 bg-red-400/10 text-red-400' :
                    'border-white/20 bg-white/5 text-white/60 hover:border-[#10B981]/50 hover:text-[#10B981] disabled:opacity-40'
                  ]"
                >
                  <Loader v-if="testState === 'testing'" :size="13" class="animate-spin" />
                  <Wifi v-else-if="testState === 'success'" :size="13" />
                  <WifiOff v-else-if="testState === 'error'" :size="13" />
                  <Wifi v-else :size="13" />
                  {{ testState === 'testing' ? '测试中...' : '测试连接' }}
                </button>
              </div>
            </div>

            <!-- 测试结果反馈 -->
            <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 -translate-y-1">
              <div v-if="testResult"
                :class="[
                  'rounded-xl px-4 py-3 text-xs border',
                  testResult.success
                    ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                    : 'bg-red-400/10 border-red-400/30 text-red-400'
                ]"
              >
                <p class="font-bold">{{ testResult.success ? '✓' : '✗' }} {{ testResult.message }}</p>
                <div v-if="testResult.models?.length" class="mt-1.5 flex flex-wrap gap-1">
                  <span v-for="m in testResult.models" :key="m"
                    class="px-2 py-0.5 rounded-md bg-[#10B981]/10 text-[10px] font-mono">{{ m }}</span>
                </div>
              </div>
            </Transition>

            <!-- API Key -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">API Key（可选）</label>
              <input v-model="form.apiKey" type="password" placeholder="sk-... 或留空"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all" />
            </div>

            <!-- 最大 Token -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">最大 Token 数（可选）</label>
              <input v-model.number="form.maxTokens" type="number" placeholder="128000"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all" />
            </div>

          </div>

          <!-- 底部按钮 -->
          <div class="p-5 border-t border-white/10 flex gap-3 shrink-0">
            <button @click="emit('close')" class="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all">取消</button>
            <button
              @click="emit('save', { ...form })"
              :disabled="!form.name || !form.baseUrl || saving"
              class="flex-1 py-2.5 bg-[#10B981] text-white text-sm font-bold rounded-xl hover:bg-[#059669] transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/20"
            >
              {{ saving ? '保存中...' : editing ? '保存修改' : '创建模型' }}
            </button>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>
