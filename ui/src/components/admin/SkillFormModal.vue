<script setup lang="ts">
/**
 * 技能表单弹窗
 * AI 指令区支持点击 MCP 工具标签，以 @工具名 格式插入到光标位置
 * 技能 = 业务逻辑（Prompt）；MCP = 工具调用（@引用）
 */
import { ref, watch } from 'vue'
import { XCircle, Zap, Globe, AtSign, HelpCircle } from 'lucide-vue-next'
import { useMcpStore } from '@/stores/mcp'
import HighlightTextarea from '@/components/common/HighlightTextarea.vue'

const props = defineProps<{
  visible: boolean
  editing?: boolean
  initialData?: any
  saving?: boolean
}>()
const emit = defineEmits<{ close: []; save: [data: any] }>()

const mcpStore = useMcpStore()

// ── 表单 ──────────────────────────────────────────────────────
const defaultForm = () => ({
  name: '',
  description: '',
  category: '数据处理',
  docUrl: '',
  aiPrompt: '',
})
const form = ref(defaultForm())

watch(() => props.visible, (val) => {
  if (val) {
    // 每次打开弹窗都重新拉取 MCP 列表，确保最新
    mcpStore.fetchMcpServices()
    const d = props.initialData
    form.value = d ? {
      name: d.name ?? '',
      description: d.description ?? '',
      category: d.category ?? '数据处理',
      docUrl: d.docUrl ?? '',
      aiPrompt: d.aiPrompt ?? '',
    } : defaultForm()
  }
})

// ── AI 指令区光标插入 @工具名 ─────────────────────────────────
const highlightTextareaRef = ref<InstanceType<typeof HighlightTextarea> | null>(null)
const showMcpTip = ref(false)

/**
 * 点击 MCP 工具标签 → 在光标位置插入 @工具名
 */
function insertMcpRef(mcpName: string) {
  highlightTextareaRef.value?.insertAtCursor(`@${mcpName}`)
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
        <div class="glass-panel w-full max-w-xl h-[680px] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10">

          <!-- 标题 -->
          <div class="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <h2 class="text-lg font-bold text-[#F59E0B] flex items-center gap-2">
              <Zap :size="18" /> {{ editing ? '编辑技能' : '新增技能' }}
            </h2>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="20" />
            </button>
          </div>

          <!-- 表单内容 -->
          <div class="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">

            <!-- 名称 + 类别（同行） -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">技能名称 *</label>
                <input v-model="form.name" type="text" placeholder="例如：高级财务审计"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all" />
              </div>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">类别</label>
                <input v-model="form.category" type="text" placeholder="例如：财务分析"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all" />
              </div>
            </div>

            <!-- 描述 -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">技能描述</label>
              <textarea v-model="form.description" rows="2" placeholder="简述该技能的业务作用..."
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all resize-none" />
            </div>

            <!-- 文档链接 -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">文档 URL</label>
              <input v-model="form.docUrl" type="url" placeholder="https://docs.example.com"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all" />
            </div>

            <!-- AI 指令区 ──────────────────────────────────── -->
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                  AI 执行指令
                  <button @click="showMcpTip = !showMcpTip" class="text-white/20 hover:text-white/50 transition-colors">
                    <HelpCircle :size="12" />
                  </button>
                </label>
                <span class="text-[10px] text-white/20">在指令中用 <span class="text-[#8B5CF6] font-mono">@工具名</span> 引用 MCP 服务</span>
              </div>

              <!-- Tip 说明 -->
              <div v-if="showMcpTip" class="mb-2 p-3 rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 text-xs text-white/60">
                <p>技能 = 业务逻辑（告诉 AI 怎么做）；MCP = 工具（AI 调用的数据接口）</p>
                <p class="mt-1">在指令中写 <span class="text-[#8B5CF6] font-mono font-bold">@SAP ERP接口</span> 即声明本技能依赖该 MCP 工具，AI 执行时将使用该工具获取数据。</p>
              </div>

              <!-- 指令文本域 -->
              <HighlightTextarea
                ref="highlightTextareaRef"
                v-model="form.aiPrompt"
                :rows="7"
                placeholder="描述业务逻辑，例如：&#10;1. 从 @SAP财务系统 中拉取当月应收账款数据&#10;2. 核对与 @ERP采购系统 的合同金额&#10;3. 输出差异报告..."
                :known-names="mcpStore.mcpServices.map(m => m.name)"
              />

              <!-- MCP 工具引用面板 -->
              <div class="mt-2">
                <div class="flex items-center justify-between mb-2">
                  <div class="flex items-center gap-1.5">
                    <Globe :size="11" class="text-[#8B5CF6]" />
                    <span class="text-[10px] text-white/40 uppercase tracking-widest">点击插入 MCP 工具引用</span>
                  </div>
                  <!-- 刷新按钮 -->
                  <button @click="mcpStore.fetchMcpServices()"
                    :disabled="mcpStore.loading"
                    class="text-[10px] text-white/30 hover:text-[#8B5CF6] transition-colors flex items-center gap-1"
                    title="刷新 MCP 列表">
                    <Globe :size="10" :class="mcpStore.loading ? 'animate-spin text-[#8B5CF6]' : ''" />
                    {{ mcpStore.loading ? '加载中...' : '刷新' }}
                  </button>
                </div>

                <!-- 加载中 -->
                <div v-if="mcpStore.loading" class="flex items-center gap-2 text-[10px] text-white/30 py-2">
                  <Globe :size="12" class="animate-spin text-[#8B5CF6]" />
                  正在获取 MCP 服务列表...
                </div>

                <!-- 空数据 -->
                <div v-else-if="!mcpStore.mcpServices.length"
                  class="text-[10px] text-white/20 italic py-2 flex items-center gap-2">
                  <span>暂无 MCP 服务</span>
                  <span class="text-white/10">·</span>
                  <button @click="mcpStore.fetchMcpServices()" class="text-[#8B5CF6] hover:underline">重新加载</button>
                  <span class="text-white/10">·</span>
                  <span>或请开发者在「后台管理」中添加</span>
                </div>

                <!-- MCP chip 列表 -->
                <div v-else class="flex flex-wrap gap-2">
                  <button
                    v-for="mcp in mcpStore.mcpServices"
                    :key="mcp.id"
                    @click="insertMcpRef(mcp.name)"
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 text-[#8B5CF6] text-xs hover:bg-[#8B5CF6]/25 hover:border-[#8B5CF6]/40 transition-all font-mono"
                    :title="mcp.description || mcp.name"
                  >
                    <AtSign :size="10" />{{ mcp.name }}
                    <span :class="[
                      'text-[8px] px-1 py-0.5 rounded font-sans font-bold',
                      mcp.connectionType === 'RestApi'    ? 'bg-blue-500/20 text-blue-400' :
                      mcp.connectionType === 'SSE'        ? 'bg-emerald-500/20 text-emerald-400' :
                                                            'bg-amber-500/20 text-amber-400'
                    ]">{{ mcp.connectionType }}</span>
                    <span :class="['w-1.5 h-1.5 rounded-full shrink-0', mcp.status === 'online' ? 'bg-[#10B981]' : 'bg-red-400']"></span>
                  </button>
                </div>
              </div>
            </div>



          </div>

          <!-- 底部按钮 -->
          <div class="p-5 border-t border-white/10 flex gap-3 shrink-0">
            <button @click="emit('close')" class="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all">取消</button>
            <button
              @click="emit('save', { ...form })"
              :disabled="!form.name || saving"
              class="flex-1 py-2.5 bg-[#F59E0B] text-white text-sm font-bold rounded-xl hover:bg-[#D97706] transition-all disabled:opacity-50 shadow-lg shadow-orange-500/20"
            >
              {{ saving ? '保存中...' : editing ? '保存修改' : '创建技能' }}
            </button>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>
