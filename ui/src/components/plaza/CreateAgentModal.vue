<script setup lang="ts">
/**
 * 新建/编辑智能体模态框
 * - 所属领域：业务 / 金融 / 财务 / HR / IT
 * - 图标宫格选择
 * - 原生模式：多选技能 + 多选 MCP 服务
 * - 外部模式：iframe URL
 */
import { ref, watch } from 'vue'
import { XCircle, Bot, CheckCircle2, Circle, Zap, Globe, Cpu } from 'lucide-vue-next'
import type { CreateAgentDto } from '@/types/agent'
import { useSkillStore } from '@/stores/skill'
import { useMcpStore } from '@/stores/mcp'
import { getModels } from '@/api/model'
import type { ModelConnection } from '@/types/model'
import IconPicker from '@/components/common/IconPicker.vue'
import IconRenderer from '@/components/common/IconRenderer.vue'

const props = defineProps<{
  visible: boolean
  editing?: boolean
  initialData?: any
  saving?: boolean
}>()
const emit = defineEmits<{ close: []; save: [data: any] }>()

const skillStore = useSkillStore()
const mcpStore = useMcpStore()

// ── 模型连接器列表 ────────────────────────────────────────────
const modelConnections = ref<ModelConnection[]>([])
async function loadModels() {
  try { modelConnections.value = await getModels() as any } catch { modelConnections.value = [] }
}

// ── 领域配置 ──────────────────────────────────────────────────
const DOMAINS = [
  { value: 'business',  label: '业务',  color: '#00D1FF' },
  { value: 'finance',   label: '金融',  color: '#F59E0B' },
  { value: 'financial', label: '财务',  color: '#10B981' },
  { value: 'hr',        label: 'HR',    color: '#EC4899' },
  { value: 'it',        label: 'IT',    color: '#8B5CF6' },
] as const

// ── 表单 ─────────────────────────────────────────────────────
const creationMode = ref<'native' | 'external'>('native')

const defaultForm = (): Partial<CreateAgentDto> => ({
  name: '', description: '', domain: 'business',
  instructions: '你是一个专业的业务助手，请根据用户需求提供专业建议。',
  skillIds: [], mcpServiceIds: [],
  externalUrl: '', icon: 'Bot',
  modelConnectionId: '',
})
const form = ref(defaultForm())
const selectedSkillIds = ref<Set<string>>(new Set())
const selectedMcpIds = ref<Set<string>>(new Set())

watch(() => props.visible, (val) => {
  if (val) {
    // 每次打开都重新拉取最新技能、MCP 和模型连接器列表
    skillStore.fetchSkills()
    mcpStore.fetchMcpServices()
    loadModels()

    if (props.initialData) {
      form.value = { ...defaultForm(), ...props.initialData }
      // 编辑时：从 modelConnection 对象回填 ID
      form.value.modelConnectionId = props.initialData.modelConnection?.id ?? props.initialData.modelConnectionId ?? ''
      creationMode.value = props.initialData.externalUrl ? 'external' : 'native'
      // backend 返回的是对象数组，需提取 id 字符串
      selectedSkillIds.value = new Set(
        (props.initialData.skills || []).map((s: any) => (typeof s === 'string' ? s : s.id))
      )
      selectedMcpIds.value = new Set(
        (props.initialData.mcpServices || []).map((m: any) => (typeof m === 'string' ? m : m.id))
      )
    } else {
      form.value = defaultForm()
      creationMode.value = 'native'
      selectedSkillIds.value = new Set()
      selectedMcpIds.value = new Set()
    }
  }
})

function toggleSkill(id: string) {
  const s = new Set(selectedSkillIds.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selectedSkillIds.value = s
}

function toggleMcp(id: string) {
  const s = new Set(selectedMcpIds.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selectedMcpIds.value = s
}

function handleSave() {
  if (!form.value.name) return
  emit('save', {
    ...form.value,
    skillIds: Array.from(selectedSkillIds.value),
    mcpServiceIds: Array.from(selectedMcpIds.value),
  })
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
        <div class="glass-panel w-full max-w-2xl h-[680px] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10">

          <!-- 标题栏 -->
          <div class="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
            <h2 class="text-2xl font-bold ai-gradient-text flex items-center gap-3">
              <!-- 当前选中图标预览 -->
              <div class="w-10 h-10 rounded-xl bg-[#00D1FF]/10 border border-[#00D1FF]/30 flex items-center justify-center shrink-0">
                <IconRenderer :name="form.icon || 'Bot'" :size="22" class="text-[#00D1FF]" />
              </div>
              {{ editing ? '编辑智能体' : '新建智能体' }}
            </h2>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="24" />
            </button>
          </div>

          <!-- 表单内容 -->
          <div class="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">

            <!-- 模式切换 -->
            <div class="flex p-1 bg-white/5 rounded-xl border border-white/10">
              <button @click="creationMode = 'native'" :class="['flex-1 py-2 text-xs font-bold rounded-lg transition-all', creationMode === 'native' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white']">原生智能体</button>
              <button @click="creationMode = 'external'" :class="['flex-1 py-2 text-xs font-bold rounded-lg transition-all', creationMode === 'external' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white']">外部智能体 (Iframe)</button>
            </div>

            <!-- 名称 + 图标（同行） -->
            <div class="flex gap-3 items-end">
              <div class="flex-1">
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">智能体名称 *</label>
                <input v-model="form.name" type="text" placeholder="例如：全球供应链风控专家" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all" />
              </div>
            </div>

            <!-- 图标选择 -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">
                智能体图标
                <span class="text-white/20 font-normal ml-1 normal-case">（当前：{{ form.icon }}）</span>
              </label>
              <IconPicker :model-value="form.icon || 'Bot'" @update:model-value="form.icon = $event" />
            </div>

            <!-- 所属领域 -->
            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">所属领域</label>
              <div class="grid grid-cols-5 gap-2">
                <button
                  v-for="d in DOMAINS"
                  :key="d.value"
                  @click="form.domain = d.value"
                  :class="[
                    'py-2.5 px-1 rounded-xl text-xs font-bold border transition-all text-center flex flex-col items-center gap-1',
                  ]"
                  :style="form.domain === d.value
                    ? { borderColor: d.color, color: d.color, background: d.color + '18' }
                    : { borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.35)' }"
                >
                  {{ d.label }}
                </button>
              </div>
            </div>

            <!-- 原生智能体专属内容 -->
            <template v-if="creationMode === 'native'">
              <!-- 模型连接器 -->
              <div>
                <label class="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Cpu :size="12" class="text-[#10B981]" /> 模型连接器
                  <span class="text-[#10B981] font-normal ml-1 normal-case">（用于对话的 AI 模型）</span>
                </label>
                <div v-if="!modelConnections.length"
                  class="text-center py-3 text-white/20 text-xs border border-dashed border-white/10 rounded-xl">
                  暂无模型连接，请先在「后台管理 → 模型连接」中创建
                </div>
                <select v-else v-model="form.modelConnectionId"
                  class="w-full border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#10B981] transition-all appearance-none select-themed">
                  <option value="">— 暂不选择 —</option>
                  <option v-for="mc in modelConnections" :key="mc.id" :value="mc.id">
                    {{ mc.name }}（{{ mc.protocol }} · {{ mc.modelId ?? '' }}）
                  </option>
                </select>
                <!-- 已选连接器 baseUrl 预览 -->
                <div v-if="form.modelConnectionId"
                  class="mt-1.5 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#10B981]/5 border border-[#10B981]/15">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse shrink-0"></span>
                  <span class="text-[10px] text-[#10B981] font-mono truncate">
                    {{ modelConnections.find(m => m.id === form.modelConnectionId)?.baseUrl }}
                  </span>
                  <span class="text-[9px] px-1.5 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] font-bold shrink-0">
                    {{ modelConnections.find(m => m.id === form.modelConnectionId)?.protocol }}
                  </span>
                </div>
              </div>

              <!-- 描述 -->
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">描述</label>
                <textarea v-model="form.description" placeholder="简述智能体的职责和目标..." rows="2" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all resize-none text-sm" />
              </div>

              <!-- 系统指令 -->
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">系统指令 (System Prompt)</label>
                <textarea v-model="form.instructions" rows="4" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all resize-none font-mono text-xs" />
              </div>

              <!-- 技能多选 -->
              <div>
                <label class="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Zap :size="12" class="text-[#F59E0B]" /> 挂载技能
                  <span class="text-[#F59E0B] font-normal ml-1 normal-case">(已选 {{ selectedSkillIds.size }})</span>
                </label>
                <div v-if="!skillStore.skills.length" class="text-center py-3 text-white/20 text-xs border border-dashed border-white/10 rounded-xl">
                  暂无技能，请先在「后台管理」中创建
                </div>
                <div v-else class="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-0.5 custom-scrollbar">
                  <button
                    v-for="skill in skillStore.skills"
                    :key="skill.id"
                    @click="toggleSkill(skill.id)"
                    :class="[
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all',
                      selectedSkillIds.has(skill.id)
                        ? 'border-[#F59E0B] bg-[#F59E0B]/10 text-white'
                        : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'
                    ]"
                  >
                    <CheckCircle2 v-if="selectedSkillIds.has(skill.id)" :size="15" class="text-[#F59E0B] shrink-0" />
                    <Circle v-else :size="15" class="shrink-0" />
                    <div class="min-w-0">
                      <p class="text-xs font-bold truncate">{{ skill.name }}</p>
                      <p class="text-[10px] text-white/30 truncate">{{ skill.category }}</p>
                    </div>
                  </button>
                </div>
              </div>

              <!-- MCP 多选 -->
              <div>
                <label class="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Globe :size="12" class="text-[#8B5CF6]" /> 挂载 MCP 服务
                  <span class="text-[#8B5CF6] font-normal ml-1 normal-case">(已选 {{ selectedMcpIds.size }})</span>
                </label>
                <div v-if="!mcpStore.mcpServices.length" class="text-center py-3 text-white/20 text-xs border border-dashed border-white/10 rounded-xl">
                  暂无 MCP 服务，请先在「后台管理」中创建
                </div>
                <div v-else class="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-0.5 custom-scrollbar">
                  <button
                    v-for="mcp in mcpStore.mcpServices"
                    :key="mcp.id"
                    @click="toggleMcp(mcp.id)"
                    :class="[
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all',
                      selectedMcpIds.has(mcp.id)
                        ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 text-white'
                        : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'
                    ]"
                  >
                    <CheckCircle2 v-if="selectedMcpIds.has(mcp.id)" :size="15" class="text-[#8B5CF6] shrink-0" />
                    <Circle v-else :size="15" class="shrink-0" />
                    <div class="min-w-0">
                      <p class="text-xs font-bold truncate">{{ mcp.name }}</p>
                      <div class="flex items-center gap-1.5 mt-0.5">
                        <span class="text-[10px] text-white/30">{{ mcp.connectionType }}</span>
                        <span :class="['w-1.5 h-1.5 rounded-full shrink-0', mcp.status === 'online' ? 'bg-[#10B981]' : 'bg-red-400']"></span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </template>

            <!-- 外部智能体专属 -->
            <template v-else>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">外部 URL *</label>
                <input v-model="form.externalUrl" type="url" placeholder="https://example.com/agent" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all" />
                <p class="text-[10px] text-white/30 mt-1.5">该智能体将以 iframe 嵌入方式在工作台中展示</p>
              </div>
            </template>

          </div>

          <!-- 底部按钮 -->
          <div class="p-6 border-t border-white/10 flex gap-4 shrink-0">
            <button @click="emit('close')" class="flex-1 py-3 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 transition-all">取消</button>
            <button
              @click="handleSave"
              :disabled="!form.name || saving"
              class="flex-1 py-3 bg-[#00D1FF] text-[#0A0F1E] font-bold rounded-xl hover:bg-[#00B8E6] transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20"
            >
              {{ saving ? '保存中...' : editing ? '保存修改' : '确认创建' }}
            </button>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>
