<script setup lang="ts">
/**
 * 添加新技能或工具 - 高品质模态弹窗
 * 参考原型设计：Tab 切换（技能/MCP）+ 卡片式布局 + 玻璃态
 */
import { ref, computed, watch } from 'vue'
import {
  X, Search, Zap, Globe, CheckCircle2, Save, Loader2,
  ChevronRight, Sparkles, Plug, Star
} from 'lucide-vue-next'
import type { Skill } from '@/types/skill'
import type { McpService } from '@/types/mcp'

const props = defineProps<{
  visible: boolean
  agentName?: string
  skills: Skill[]
  mcpServices: McpService[]
  checkedSkillIds: Set<string>
  checkedMcpIds: Set<string>
  saving?: boolean
  dirty?: boolean
}>()

const emit = defineEmits<{
  close: []
  toggleSkill: [id: string]
  toggleMcp: [id: string]
  confirm: []
}>()

// Tab: 'skill' | 'mcp'
const activeTab = ref<'skill' | 'mcp'>('skill')
const searchQuery = ref('')

watch(() => props.visible, (v) => {
  if (v) { activeTab.value = 'skill'; searchQuery.value = '' }
})

const filteredSkills = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return props.skills.filter(s => !q || s.name.toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q))
})
const filteredMcps = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return props.mcpServices.filter(m => !q || m.name.toLowerCase().includes(q))
})

const checkedSkillCount = computed(() => props.skills.filter(s => props.checkedSkillIds.has(s.id)).length)
const checkedMcpCount = computed(() => props.mcpServices.filter(m => props.checkedMcpIds.has(m.id)).length)
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-250 ease-out"
      enter-from-class="opacity-0 scale-95"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0 scale-95">

      <div v-if="visible"
        class="fixed inset-0 z-50 flex items-center justify-center p-6"
        @click.self="emit('close')">

        <!-- 背景遮罩 -->
        <div class="absolute inset-0 bg-[#020810]/75 backdrop-blur-md"></div>

        <!-- 弹窗主体 -->
        <div class="relative w-full max-w-lg flex flex-col max-h-[78vh] rounded-3xl overflow-hidden shadow-2xl shadow-black/60"
          style="background: linear-gradient(145deg, rgba(13,21,40,0.97) 0%, rgba(8,13,26,0.99) 100%); border: 1px solid rgba(255,255,255,0.1)">

          <!-- 顶部装饰光效 -->
          <div class="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00D1FF]/40 to-transparent"></div>

          <!-- ── 弹窗头部 ── -->
          <div class="px-6 pt-5 pb-4 shrink-0">
            <div class="flex items-start justify-between">
              <div>
                <div class="flex items-center gap-2 mb-1">
                  <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-[#00D1FF]/20 to-[#8B5CF6]/20 border border-[#00D1FF]/20 flex items-center justify-center">
                    <Sparkles :size="13" class="text-[#00D1FF]" />
                  </div>
                  <h3 class="font-bold text-base">添加技能 / 工具</h3>
                </div>
                <p class="text-xs text-white/40">
                  为 <span class="text-[#00D1FF]/80 font-medium">{{ agentName }}</span> 配置能力
                </p>
              </div>
              <button @click="emit('close')"
                class="p-2 text-white/30 hover:text-white hover:bg-white/10 rounded-xl transition-all">
                <X :size="16" />
              </button>
            </div>

            <!-- 搜索框 -->
            <div class="mt-4 relative">
              <Search :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
              <input v-model="searchQuery" type="text" placeholder="搜索名称..."
                class="w-full pl-9 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#00D1FF]/40 transition-all" />
            </div>

            <!-- Tab 切换 -->
            <div class="mt-3 flex gap-1.5 bg-white/4 rounded-xl p-1">
              <button @click="activeTab = 'skill'"
                :class="['flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all',
                  activeTab === 'skill'
                    ? 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/25'
                    : 'text-white/40 hover:text-white/70']">
                <Zap :size="12" /> 技能
                <span :class="['px-1.5 py-0.5 rounded-full text-[9px] font-bold',
                  activeTab === 'skill' ? 'bg-[#F59E0B]/20 text-[#F59E0B]' : 'bg-white/10 text-white/30']">
                  {{ checkedSkillCount }}/{{ skills.length }}
                </span>
              </button>
              <button @click="activeTab = 'mcp'"
                :class="['flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all',
                  activeTab === 'mcp'
                    ? 'bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25'
                    : 'text-white/40 hover:text-white/70']">
                <Globe :size="12" /> MCP 工具
                <span :class="['px-1.5 py-0.5 rounded-full text-[9px] font-bold',
                  activeTab === 'mcp' ? 'bg-[#8B5CF6]/20 text-[#8B5CF6]' : 'bg-white/10 text-white/30']">
                  {{ checkedMcpCount }}/{{ mcpServices.length }}
                </span>
              </button>
            </div>
          </div>

          <!-- ── 列表内容 ── -->
          <div class="flex-1 overflow-y-auto px-4 pb-2 custom-scrollbar space-y-2">

            <!-- 技能 Tab -->
            <template v-if="activeTab === 'skill'">
              <div v-if="!filteredSkills.length" class="text-center py-10 text-white/25 text-sm">
                <Zap :size="32" class="mx-auto mb-3 opacity-20" />
                {{ searchQuery ? '无匹配技能' : '暂无可用技能，请先在能力中心创建' }}
              </div>
              <button v-for="s in filteredSkills" :key="s.id"
                @click="emit('toggleSkill', s.id)"
                :class="['w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all text-left group',
                  checkedSkillIds.has(s.id)
                    ? 'bg-gradient-to-r from-[#F59E0B]/10 to-[#F59E0B]/5 border-[#F59E0B]/30'
                    : 'bg-white/3 border-white/6 hover:bg-white/6 hover:border-white/12']">
                <!-- 图标 -->
                <div :class="['w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all',
                  checkedSkillIds.has(s.id)
                    ? 'bg-gradient-to-br from-[#F59E0B]/30 to-[#F59E0B]/10 shadow-lg shadow-[#F59E0B]/20'
                    : 'bg-white/5 group-hover:bg-white/10']">
                  <Zap :size="18" :class="checkedSkillIds.has(s.id) ? 'text-[#F59E0B]' : 'text-white/30'" />
                </div>
                <!-- 文字 -->
                <div class="flex-1 min-w-0">
                  <p :class="['text-sm font-semibold truncate', checkedSkillIds.has(s.id) ? 'text-white' : 'text-white/70 group-hover:text-white']">
                    {{ s.name }}</p>
                  <p class="text-[11px] text-white/30 truncate mt-0.5">{{ s.category || '通用技能' }}</p>
                </div>
                <!-- 状态徽章 -->
                <div :class="['w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all',
                  checkedSkillIds.has(s.id) ? 'bg-[#F59E0B] shadow-md shadow-[#F59E0B]/40' : 'border-2 border-white/15']">
                  <CheckCircle2 v-if="checkedSkillIds.has(s.id)" :size="12" class="text-[#0A0F1E]" />
                </div>
              </button>
            </template>

            <!-- MCP Tab -->
            <template v-else>
              <div v-if="!filteredMcps.length" class="text-center py-10 text-white/25 text-sm">
                <Plug :size="32" class="mx-auto mb-3 opacity-20" />
                {{ searchQuery ? '无匹配工具' : '暂无 MCP 服务，请先在后台管理中添加' }}
              </div>
              <button v-for="m in filteredMcps" :key="m.id"
                @click="emit('toggleMcp', m.id)"
                :class="['w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all text-left group',
                  checkedMcpIds.has(m.id)
                    ? 'bg-gradient-to-r from-[#8B5CF6]/10 to-[#8B5CF6]/5 border-[#8B5CF6]/30'
                    : 'bg-white/3 border-white/6 hover:bg-white/6 hover:border-white/12']">
                <!-- 图标 -->
                <div :class="['w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all',
                  checkedMcpIds.has(m.id)
                    ? 'bg-gradient-to-br from-[#8B5CF6]/30 to-[#8B5CF6]/10 shadow-lg shadow-[#8B5CF6]/20'
                    : 'bg-white/5 group-hover:bg-white/10']">
                  <Globe :size="18" :class="checkedMcpIds.has(m.id) ? 'text-[#8B5CF6]' : 'text-white/30'" />
                </div>
                <!-- 文字 -->
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <p :class="['text-sm font-semibold truncate', checkedMcpIds.has(m.id) ? 'text-white' : 'text-white/70 group-hover:text-white']">
                      {{ m.name }}</p>
                    <!-- 在线状态 -->
                    <span :class="['text-[9px] px-1.5 py-0.5 rounded-full font-bold shrink-0',
                      m.status === 'online' ? 'bg-[#10B981]/15 text-[#10B981]' : 'bg-red-400/15 text-red-400']">
                      {{ m.status === 'online' ? 'ONLINE' : 'OFFLINE' }}
                    </span>
                  </div>
                  <p class="text-[11px] text-white/30 truncate mt-0.5">{{ m.connectionType }} · {{ m.description || '无描述' }}</p>
                </div>
                <!-- 状态徽章 -->
                <div :class="['w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all',
                  checkedMcpIds.has(m.id) ? 'bg-[#8B5CF6] shadow-md shadow-[#8B5CF6]/40' : 'border-2 border-white/15']">
                  <CheckCircle2 v-if="checkedMcpIds.has(m.id)" :size="12" class="text-white" />
                </div>
              </button>
            </template>

          </div>

          <!-- ── 底部操作栏 ── -->
          <div class="shrink-0 px-5 py-4 border-t border-white/8"
            style="background: linear-gradient(to top, rgba(8,13,26,0.8) 0%, transparent 100%)">
            <!-- 已选摘要 -->
            <div class="flex items-center gap-3 mb-3">
              <div v-if="checkedSkillCount" class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/20">
                <Zap :size="10" class="text-[#F59E0B]" />
                <span class="text-[11px] text-[#F59E0B] font-medium">{{ checkedSkillCount }} 个技能</span>
              </div>
              <div v-if="checkedMcpCount" class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#8B5CF6]/10 border border-[#8B5CF6]/20">
                <Globe :size="10" class="text-[#8B5CF6]" />
                <span class="text-[11px] text-[#8B5CF6] font-medium">{{ checkedMcpCount }} 个工具</span>
              </div>
              <span v-if="!checkedSkillCount && !checkedMcpCount" class="text-[11px] text-white/25">尚未选择任何技能或工具</span>
            </div>
            <!-- 操作按钮 -->
            <div class="flex gap-2">
              <button @click="emit('close')"
                class="flex-none px-5 py-2.5 rounded-xl text-xs font-bold bg-white/6 text-white/50 hover:bg-white/10 hover:text-white border border-white/8 transition-all">
                取消
              </button>
              <button @click="emit('confirm')" :disabled="!dirty || saving"
                :class="['flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                  dirty && !saving
                    ? 'bg-gradient-to-r from-[#00D1FF] to-[#0099CC] text-[#0A0F1E] hover:opacity-90 shadow-lg shadow-[#00D1FF]/25'
                    : 'bg-white/5 text-white/25 cursor-not-allowed']">
                <Loader2 v-if="saving" :size="13" class="animate-spin" />
                <Save v-else :size="13" />
                {{ saving ? '正在保存...' : dirty ? '确认保存配置' : '配置未变更' }}
              </button>
            </div>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>
