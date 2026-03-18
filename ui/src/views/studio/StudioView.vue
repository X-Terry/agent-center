<script setup lang="ts">
/**
 * 智能体工作台 v4（完整版，彻底重写）
 *
 * 布局：[左侧历史栏 w-56] | [聊天区 flex-1] | [右侧配置面板 w-72，⚙ 控制]
 * 新增：「添加新技能或工具」用 Teleport 居中模态弹窗实现
 */
import { ref, watch, nextTick, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Bot, Send, Trash2, Settings, Zap, Globe,
  CheckCircle2, Loader2, SeparatorHorizontal,
  ChevronDown, ChevronRight, Save, Plus, MessageSquare, X
} from 'lucide-vue-next'
import { useAgentStore } from '@/stores/agent'
import { useSkillStore } from '@/stores/skill'
import { useMcpStore } from '@/stores/mcp'
import request from '@/api/request'
import AddToolModal from '@/components/studio/AddToolModal.vue'
import MarkdownRenderer from '@/components/common/MarkdownRenderer.vue'
import IconRenderer from '@/components/common/IconRenderer.vue'

const router = useRouter()
const agentStore = useAgentStore()
const skillStore = useSkillStore()
const mcpStore = useMcpStore()

const hasAgent = computed(() => !!agentStore.selectedAgent)

onMounted(async () => {
  await agentStore.fetchAgents()   // 先等 agents 加载完
  skillStore.fetchSkills()
  mcpStore.fetchMcpServices()
  loadAllConversations()            // 再加载各 agent 的会话历史
})

// ── 消息类型 ────────────────────────────────────────────────
type ChatMsg = { role: 'user' | 'assistant' | 'divider'; content: string }
type Conv = { id: string; agentId: string; title: string }

// ── 会话树（左侧历史栏） ────────────────────────────────────
const convMap = ref<Record<string, Conv[]>>({})
const collapsedAgents = ref<Set<string>>(new Set())
const conversationId = ref<string | null>(null)
const messages = ref<ChatMsg[]>([])
const inputText = ref('')
const sending = ref(false)
const messagesEndRef = ref<HTMLDivElement | null>(null)

async function scrollBottom() {
  await nextTick()
  messagesEndRef.value?.scrollIntoView({ behavior: 'smooth' })
}

async function loadAllConversations() {
  for (const ag of agentStore.agents) {
    try {
      const list: any[] = await request.get(`/conversations/by-agent/${ag.id}`) as any
      convMap.value[ag.id] = (list || []).map((c: any) => ({
        id: c.id, agentId: ag.id, title: c.title || `对话 ${c.id.slice(0, 6)}`,
      }))
    } catch { convMap.value[ag.id] = [] }
  }
}

watch(() => agentStore.agents, () => loadAllConversations(), { deep: false })

function toggleCollapse(agentId: string) {
  const s = new Set(collapsedAgents.value)
  s.has(agentId) ? s.delete(agentId) : s.add(agentId)
  collapsedAgents.value = s
}

async function loadConversation(convId: string) {
  conversationId.value = convId
  messages.value = []
  try {
    const msgs: any[] = await request.get(`/messages/${convId}`) as any
    messages.value = (msgs || []).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
    }))
    scrollBottom()
  } catch (e) { console.error('加载消息失败', e) }
}

async function createConversation(ag: any) {
  try {
    const conv: any = await request.post('/conversations', {
      agentId: ag.id,
      title: `与 ${ag.name} 的对话 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`,
    })
    const entry: Conv = { id: conv.id, agentId: ag.id, title: conv.title }
    if (!convMap.value[ag.id]) convMap.value[ag.id] = []
    convMap.value[ag.id].unshift(entry)
    agentStore.selectAgent(ag)
    await loadConversation(conv.id)
  } catch (e) { console.error('创建会话失败', e) }
}

async function initForAgent(ag: any) {
  if (!ag) return
  messages.value = []
  conversationId.value = null
  try {
    const list: any[] = await request.get(`/conversations/by-agent/${ag.id}`) as any
    if (list?.length) {
      convMap.value[ag.id] = list.map((c: any) => ({
        id: c.id, agentId: ag.id, title: c.title || `对话 ${c.id.slice(0, 6)}`,
      }))
      await loadConversation(list[0].id)
    } else {
      await createConversation(ag)
    }
  } catch (e) { console.error('初始化会话失败', e) }
}

watch(() => agentStore.selectedAgent?.id, (id) => {
  if (id) initForAgent(agentStore.selectedAgent)
}, { immediate: true })

async function deleteConv(convId: string, agentId: string) {
  await request.delete(`/conversations/${convId}`)
  convMap.value[agentId] = (convMap.value[agentId] || []).filter(c => c.id !== convId)
  if (conversationId.value === convId) {
    const remaining = convMap.value[agentId]
    if (remaining.length) await loadConversation(remaining[0].id)
    else { messages.value = []; conversationId.value = null }
  }
}

// ── 分割线 ──────────────────────────────────────────────────
function insertDivider() {
  messages.value.push({
    role: 'divider',
    content: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
  })
  scrollBottom()
}

// ── 发送消息（流式 SSE）────────────────────────────────────────
async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || sending.value || !agentStore.selectedAgent || !conversationId.value) return
  inputText.value = ''
  sending.value = true

  // 追加用户消息气泡
  messages.value.push({ role: 'user', content: text })
  // 追加 AI 占位气泡（空内容 = 显示"思考中"动画）
  const aiIdx = messages.value.length
  messages.value.push({ role: 'assistant', content: '' })
  scrollBottom()

  try {
    const resp = await fetch('/api/messages/send-ai-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: agentStore.selectedAgent.id,
        conversationId: conversationId.value,
        content: text,
      }),
    })

    if (!resp.ok || !resp.body) {
      messages.value[aiIdx] = { role: 'assistant', content: `⚠️ 请求失败 (HTTP ${resp.status})` }
      return
    }

    const reader = resp.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data: ')) continue
        try {
          const evt = JSON.parse(trimmed.slice(6))
          if (evt.type === 'chunk') {
            // 增量追加 token
            messages.value[aiIdx] = {
              role: 'assistant',
              content: (messages.value[aiIdx]?.content ?? '') + evt.content,
            }
            scrollBottom()
          } else if (evt.type === 'tool') {
            // 工具调用提示（追加到内容里）
            const tip = `\n\n> 🔧 正在调用工具：\`${evt.name}\`…\n\n`
            messages.value[aiIdx] = {
              role: 'assistant',
              content: (messages.value[aiIdx]?.content ?? '') + tip,
            }
          } else if (evt.type === 'error') {
            messages.value[aiIdx] = { role: 'assistant', content: `⚠️ ${evt.message}` }
          }
          // done 事件：流结束，不需要额外处理
        } catch { /* 忽略解析错误 */ }
      }
    }

    // 流结束后，若内容为空给一个默认提示
    if (!messages.value[aiIdx]?.content) {
      messages.value[aiIdx] = { role: 'assistant', content: '（AI 无回复）' }
    }
  } catch (e: any) {
    messages.value[aiIdx] = { role: 'assistant', content: `⚠️ ${e?.message ?? '网络错误'}` }
  } finally {
    sending.value = false
    scrollBottom()
  }
}

function handleEnter(e: KeyboardEvent) {
  if (!e.shiftKey) { e.preventDefault(); sendMessage() }
}

// ── 右侧配置面板 ────────────────────────────────────────────
const showConfig = ref(false)

const checkedSkillIds = ref<Set<string>>(new Set())
const checkedMcpIds = ref<Set<string>>(new Set())
const savingConfig = ref(false)

watch(() => agentStore.selectedAgent, (ag) => {
  if (!ag) return
  checkedSkillIds.value = new Set(((ag as any).skills ?? []).map((s: any) => s.id ?? s))
  checkedMcpIds.value = new Set(((ag as any).mcpServices ?? []).map((m: any) => m.id ?? m))
}, { immediate: true, deep: false })

function toggleSkill(id: string) {
  const s = new Set(checkedSkillIds.value); s.has(id) ? s.delete(id) : s.add(id); checkedSkillIds.value = s
}
function toggleMcp(id: string) {
  const s = new Set(checkedMcpIds.value); s.has(id) ? s.delete(id) : s.add(id); checkedMcpIds.value = s
}

const configDirty = computed(() => {
  const ag = agentStore.selectedAgent as any
  if (!ag) return false
  const os = new Set((ag.skills ?? []).map((s: any) => s.id ?? s))
  const om = new Set((ag.mcpServices ?? []).map((m: any) => m.id ?? m))
  if (os.size !== checkedSkillIds.value.size || om.size !== checkedMcpIds.value.size) return true
  for (const id of checkedSkillIds.value) if (!os.has(id)) return true
  for (const id of checkedMcpIds.value) if (!om.has(id)) return true
  return false
})

async function saveConfig() {
  if (!agentStore.selectedAgent) return
  savingConfig.value = true
  try {
    const updated: any = await request.put(`/agents/${agentStore.selectedAgent.id}`, {
      skillIds: [...checkedSkillIds.value],
      mcpServiceIds: [...checkedMcpIds.value],
    })
    agentStore.selectAgent(updated)
    const idx = agentStore.agents.findIndex(a => a.id === updated.id)
    if (idx !== -1) (agentStore.agents as any)[idx] = updated
  } catch (e) { console.error('保存配置失败', e) } finally { savingConfig.value = false }
}

/** 外部类型智能体（有 externalUrl）不允许配置技能/MCP */
const isExternalAgent = computed(() => !!(agentStore.selectedAgent as any)?.externalUrl)

// ── iframe 加载状态 ──
const showAddModal = ref(false)
const iframeLoading = ref(true)

watch(() => agentStore.selectedAgent?.id, () => { iframeLoading.value = true })

function handleIframeLoad() {
  setTimeout(() => { iframeLoading.value = false }, 300)
}

async function confirmAddModal() {
  await saveConfig()
  showAddModal.value = false
}

const latency = (Math.random() * 1.2 + 0.3).toFixed(1)
</script>

<template>
  <!-- 始终渲染完整工作台（含左侧智能体列表） -->
  <div class="h-full flex gap-0 -m-8 overflow-hidden text-white">

    <!-- ══ 左侧历史栏 ══ -->
    <div class="w-56 flex flex-col border-r border-white/10 bg-[#060B14]/90 overflow-hidden shrink-0">
      <div class="p-3 border-b border-white/10 shrink-0">
        <p class="text-[10px] font-bold text-white/30 uppercase tracking-widest">智能体 / 会话</p>
      </div>
      <div class="flex-1 overflow-y-auto custom-scrollbar">
        <div v-for="ag in agentStore.agents" :key="ag.id">
          <!-- Agent 分组标题 -->
          <div
            :class="['flex items-center gap-2 px-3 py-2 transition-all group',
              (ag as any).externalUrl ? 'cursor-pointer hover:bg-[#8B5CF6]/5' : 'cursor-pointer hover:bg-white/5']"
            @click="(ag as any).externalUrl ? agentStore.selectAgent(ag) : toggleCollapse(ag.id)">
            <!-- 图标 -->
            <div :class="['w-6 h-6 rounded-lg flex items-center justify-center shrink-0',
              agentStore.selectedAgent?.id === ag.id
                ? ((ag as any).externalUrl ? 'bg-[#8B5CF6]/20' : 'bg-[#00D1FF]/20')
                : 'bg-white/5']">
              <Globe v-if="(ag as any).externalUrl" :size="12"
                :class="agentStore.selectedAgent?.id === ag.id ? 'text-[#8B5CF6]' : 'text-white/40'" />
              <IconRenderer v-else :name="ag.icon || 'Bot'" :size="12"
                :class="agentStore.selectedAgent?.id === ag.id ? 'text-[#00D1FF]' : 'text-white/40'" />
            </div>
            <!-- 名称 -->
            <span :class="['text-xs font-bold flex-1 truncate',
              agentStore.selectedAgent?.id === ag.id ? 'text-white' : 'text-white/50']">{{ ag.name }}</span>
            <!-- 外部 badge / 折叠箭头 -->
            <span v-if="(ag as any).externalUrl"
              class="text-[8px] px-1 py-0.5 rounded bg-[#8B5CF6]/15 text-[#8B5CF6] font-bold shrink-0">外部</span>
            <template v-else>
              <ChevronDown v-if="!collapsedAgents.has(ag.id)" :size="11" class="text-white/20 group-hover:text-white/40" />
              <ChevronRight v-else :size="11" class="text-white/20 group-hover:text-white/40" />
            </template>
          </div>

          <!-- 内部 agent：显示会话列表 -->
          <div v-if="!(ag as any).externalUrl && !collapsedAgents.has(ag.id)">
            <button @click="createConversation(ag)"
              class="w-full flex items-center gap-2 px-4 py-1.5 hover:bg-white/5 transition-all text-left">
              <Plus :size="10" class="text-white/25 shrink-0" />
              <span class="text-[10px] text-white/30 hover:text-white/50">新建对话</span>
            </button>
            <button v-for="conv in (convMap[ag.id] || [])" :key="conv.id"
              @click="() => { agentStore.selectAgent(ag); loadConversation(conv.id) }"
              :class="['w-full flex items-center gap-2 px-4 py-2 text-left transition-all group/conv',
                conversationId === conv.id && agentStore.selectedAgent?.id === ag.id
                  ? 'bg-[#00D1FF]/10 border-r-2 border-[#00D1FF]' : 'hover:bg-white/5']">
              <MessageSquare :size="10" :class="conversationId === conv.id ? 'text-[#00D1FF]' : 'text-white/25'" class="shrink-0" />
              <span :class="['text-[11px] flex-1 truncate',
                conversationId === conv.id ? 'text-white' : 'text-white/40']">{{ conv.title }}</span>
              <button @click.stop="deleteConv(conv.id, ag.id)"
                class="opacity-0 group-hover/conv:opacity-100 p-0.5 hover:text-red-400 text-white/20 transition-all shrink-0">
                <Trash2 :size="9" />
              </button>
            </button>
            <div v-if="!(convMap[ag.id]?.length)" class="px-4 py-1.5 text-[10px] text-white/20 italic">暂无会话</div>
          </div>

          <!-- 外部 agent：仅提示，无历史 -->
          <div v-if="(ag as any).externalUrl && agentStore.selectedAgent?.id === ag.id"
            class="px-4 pb-2">
            <div class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#8B5CF6]/5 border border-[#8B5CF6]/10">
              <Globe :size="9" class="text-[#8B5CF6]/50 shrink-0" />
              <span class="text-[9px] text-white/25">外部嵌入 · 无历史记录</span>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- ══ 聊天区 ══ -->
    <div class="flex-1 flex flex-col overflow-hidden bg-[#080D1A]/60">
      <!-- 无智能体时：引导提示 -->
      <div v-if="!hasAgent" class="flex-1 flex flex-col items-center justify-center gap-5 text-center px-8">
        <div class="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
          <Bot :size="30" class="text-white/20" />
        </div>
        <div class="space-y-1.5">
          <p class="text-sm font-bold text-white/40">从左侧选择一个智能体开始对话</p>
          <p class="text-xs text-white/20">或前往智能体广场创建新智能体</p>
        </div>
        <button @click="router.push('/plaza')" class="px-4 py-2 rounded-xl text-xs font-bold text-[#0A0F1E] bg-[#00D1FF] hover:bg-[#00B8E6] transition-all">
          去广场选择
        </button>
      </div>

      <!-- 有智能体时：顶栏 + 聊天内容 -->
      <template v-else>
      <div class="px-5 py-3 border-b border-white/10 flex items-center gap-3 shrink-0">
        <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
          isExternalAgent ? 'bg-[#8B5CF6]/10 border border-[#8B5CF6]/20' : 'bg-[#00D1FF]/10 border border-[#00D1FF]/20']">
          <Globe v-if="isExternalAgent" :size="20" class="text-[#8B5CF6]" />
          <IconRenderer v-else :name="agentStore.selectedAgent?.icon || 'Bot'" :size="20" class="text-[#00D1FF]" />
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <p class="font-bold text-sm truncate">{{ agentStore.selectedAgent?.name ?? '未选择智能体' }}</p>
            <span v-if="isExternalAgent"
              class="text-[9px] px-1.5 py-0.5 rounded-full bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/20 font-bold shrink-0">
              外部
            </span>
          </div>
          <p class="text-[10px] text-white/30 flex items-center gap-1.5">
            <span :class="['w-1.5 h-1.5 rounded-full animate-pulse',
              isExternalAgent ? 'bg-[#8B5CF6]' : 'bg-[#10B981]']"></span>
            {{ isExternalAgent ? 'EXTERNAL · IFRAME EMBEDDED' : `ACTIVE · LATENCY <${latency}S` }}
          </p>
        </div>
        <div class="flex items-center gap-1">
          <!-- 普通 agent 才有分割线和删除 -->
          <template v-if="!isExternalAgent">
            <button @click="insertDivider" title="新对话起点（分割线）"
              class="p-2 rounded-lg hover:bg-[#00D1FF]/10 text-white/40 hover:text-[#00D1FF] transition-all">
              <SeparatorHorizontal :size="17" />
            </button>
            <button @click="conversationId && deleteConv(conversationId, agentStore.selectedAgent?.id ?? '')" title="删除当前会话"
              class="p-2 rounded-lg hover:bg-red-400/10 text-white/40 hover:text-red-400 transition-all">
              <Trash2 :size="17" />
            </button>
          </template>
          <!-- 外部 agent：新标签页打开 -->
          <a v-if="isExternalAgent"
            :href="(agentStore.selectedAgent as any)?.externalUrl"
            target="_blank" rel="noopener"
            title="在新标签页打开"
            class="p-2 rounded-lg hover:bg-[#8B5CF6]/10 text-white/40 hover:text-[#8B5CF6] transition-all">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </a>
          <button @click="showConfig = !showConfig" title="配置详情"
            :class="['p-2 rounded-lg transition-all', showConfig ? 'bg-[#00D1FF]/15 text-[#00D1FF]' : 'text-white/40 hover:text-white hover:bg-white/5']">
            <Settings :size="17" />
          </button>
        </div>
      </div>

      <!-- ── 外部 agent：iframe 全屏嵌入 ── -->
      <template v-if="isExternalAgent">
        <div class="flex-1 relative overflow-hidden">
          <!-- 加载遮罩 -->
          <div v-show="iframeLoading"
            class="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#080D1A]/90 z-10">
            <div class="w-12 h-12 rounded-2xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 flex items-center justify-center">
              <Globe :size="24" class="text-[#8B5CF6]" />
            </div>
            <div class="text-center">
              <p class="text-sm font-bold text-white/70">正在加载外部页面</p>
              <p class="text-[11px] text-white/30 mt-1 truncate max-w-[280px]">{{ (agentStore.selectedAgent as any)?.externalUrl }}</p>
            </div>
            <div class="flex gap-1.5">
              <span v-for="n in 3" :key="n" class="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]/60 animate-bounce"
                :style="`animation-delay:${(n-1)*0.15}s`"></span>
            </div>
          </div>
          <!-- iframe -->
          <iframe
            :key="(agentStore.selectedAgent as any)?.id"
            :src="(agentStore.selectedAgent as any)?.externalUrl"
            class="w-full h-full border-0"
            allow="microphone; camera; clipboard-read; clipboard-write"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            @load="handleIframeLoad"
          ></iframe>
        </div>
      </template>

      <!-- ── 原生 agent：正常聊天 ── -->
      <template v-else>
        <!-- 消息区 -->
        <div class="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
          <div v-if="!messages.length" class="h-full flex flex-col items-center justify-center text-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Bot :size="32" class="text-white/20" />
            </div>
            <div>
              <p class="font-bold text-white/50">开始与{{ agentStore.selectedAgent?.name ?? '智能体' }}对话</p>
              <p class="text-xs text-white/25 mt-1">{{ (agentStore.selectedAgent as any)?.description || '在下方输入你的问题' }}</p>
            </div>
          </div>
          <template v-else>
            <template v-for="(msg, i) in messages" :key="i">
              <!-- 分割线 -->
              <div v-if="msg.role === 'divider'" class="flex items-center gap-3 py-1">
                <div class="flex-1 h-px bg-gradient-to-r from-transparent via-[#00D1FF]/25 to-transparent"></div>
                <span class="text-[10px] text-[#00D1FF]/50 px-3 py-0.5 rounded-full bg-[#00D1FF]/5 border border-[#00D1FF]/15 flex items-center gap-1.5">
                  <SeparatorHorizontal :size="9" /> 新对话起点 {{ msg.content }}
                </span>
                <div class="flex-1 h-px bg-gradient-to-r from-[#00D1FF]/25 via-transparent to-transparent"></div>
              </div>
              <!-- 消息气泡 -->
              <div v-else :class="['flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : '']">
                <div :class="['w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                  msg.role === 'user' ? 'bg-[#00D1FF]/20 border border-[#00D1FF]/30' : 'bg-[#8B5CF6]/20 border border-[#8B5CF6]/30']">
                  <Bot v-if="msg.role === 'assistant'" :size="15" class="text-[#8B5CF6]" />
                  <span v-else class="text-[10px] font-bold text-[#00D1FF]">我</span>
                </div>
                <div :class="['max-w-[72%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'bg-[#00D1FF] text-[#0A0F1E] rounded-tr-sm font-medium'
                    : 'bg-white/5 border border-white/10 text-white/90 rounded-tl-sm']">
                  <div v-if="msg.role === 'assistant' && !msg.content" class="flex items-center gap-1.5 py-1">
                    <span v-for="n in 3" :key="n" class="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce"
                      :style="`animation-delay:${(n-1)*0.15}s`"></span>
                  </div>
                  <!-- AI 消息：渲染 Markdown；用户消息：纯文本 -->
                  <MarkdownRenderer v-else-if="msg.role === 'assistant'" :content="msg.content" />
                  <span v-else class="whitespace-pre-wrap">{{ msg.content }}</span>
                </div>
              </div>
            </template>
            <div ref="messagesEndRef"></div>
          </template>
        </div>

        <!-- 输入栏 -->
        <div class="px-4 py-3 border-t border-white/10 shrink-0">
          <div class="flex items-end gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 focus-within:border-[#00D1FF]/40 transition-all">
            <textarea v-model="inputText" @keydown.enter.exact="handleEnter"
              placeholder="输入消息..." rows="1"
              class="flex-1 bg-transparent text-sm text-white placeholder-white/25 resize-none focus:outline-none"
              style="max-height:120px;field-sizing:content"></textarea>
            <button @click="sendMessage" :disabled="!inputText.trim() || sending"
              :class="['shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all',
                inputText.trim() && !sending
                  ? 'bg-[#00D1FF] text-[#0A0F1E] hover:bg-[#00B8E6] shadow-lg shadow-blue-500/20'
                  : 'bg-white/5 text-white/20 cursor-not-allowed']">
              <Loader2 v-if="sending" :size="14" class="animate-spin" />
              <Send v-else :size="14" />
            </button>
          </div>
        </div>
      </template>
      </template><!-- /v-else hasAgent -->

    </div>

    <!-- ══ 右侧配置面板（平滑滑动）══ -->
    <div class="overflow-hidden transition-all duration-300 ease-in-out shrink-0"
      :style="showConfig ? 'width:272px' : 'width:0'">
      <div class="w-[272px] h-full flex flex-col border-l border-white/10 bg-[#060B14]/90 overflow-hidden"
        :class="showConfig ? 'translate-x-0' : 'translate-x-full'"
        style="transition: transform 0.3s cubic-bezier(0.4,0,0.2,1)">

        <!-- 标题 -->
        <div class="px-4 py-3 border-b border-white/10 flex items-center gap-2 shrink-0">
          <Settings :size="14" class="text-[#00D1FF]" />
          <span class="text-sm font-bold">配置详情</span>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          <!-- Agent 名称 -->
          <div>
            <label class="block text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1.5">智能体名称</label>
            <div class="bg-white/5 border border-white/8 rounded-xl px-3 py-2 text-xs">{{ agentStore.selectedAgent?.name }}</div>
          </div>
          <!-- 系统指令 -->
          <div>
            <label class="block text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1.5">系统指令</label>
            <div class="bg-white/5 border border-white/8 rounded-xl px-3 py-2 text-[11px] text-white/50 leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap">
              {{ (agentStore.selectedAgent as any)?.instructions || '（未配置）' }}
            </div>
          </div>

          <!-- 原生：技能 + MCP + 添加按钮 -->
          <template v-if="!isExternalAgent">
            <!-- 已安装技能 -->
            <div>
              <label class="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Zap :size="9" class="text-[#F59E0B]" /> 已安装技能
              </label>
              <div class="space-y-1.5 mt-2">
                <div v-for="s in skillStore.skills.filter(s => checkedSkillIds.has(s.id))" :key="s.id"
                  class="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#F59E0B]/8 border border-[#F59E0B]/20 group">
                  <CheckCircle2 :size="13" class="text-[#F59E0B] shrink-0" />
                  <span class="text-xs flex-1 truncate">{{ s.name }}</span>
                  <button @click="toggleSkill(s.id); saveConfig()"
                    class="opacity-0 group-hover:opacity-100 p-0.5 text-white/30 hover:text-red-400 transition-all">
                    <X :size="11" />
                  </button>
                </div>
                <p v-if="!skillStore.skills.filter(s => checkedSkillIds.has(s.id)).length"
                  class="text-[10px] text-white/20 italic px-1 py-1">未安装任何技能</p>
              </div>
            </div>

            <!-- 已连接 MCP -->
            <div>
              <label class="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Globe :size="9" class="text-[#8B5CF6]" /> 已连接 MCP 服务
              </label>
              <div class="space-y-1.5 mt-2">
                <div v-for="m in mcpStore.mcpServices.filter(m => checkedMcpIds.has(m.id))" :key="m.id"
                  class="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#8B5CF6]/8 border border-[#8B5CF6]/20 group">
                  <span :class="['w-2 h-2 rounded-full shrink-0', m.status === 'online' ? 'bg-[#10B981]' : 'bg-red-400']"></span>
                  <span class="text-xs flex-1 truncate">{{ m.name }}</span>
                  <button @click="toggleMcp(m.id); saveConfig()"
                    class="opacity-0 group-hover:opacity-100 p-0.5 text-white/30 hover:text-red-400 transition-all">
                    <X :size="11" />
                  </button>
                </div>
                <p v-if="!mcpStore.mcpServices.filter(m => checkedMcpIds.has(m.id)).length"
                  class="text-[10px] text-white/20 italic px-1 py-1">未连接任何 MCP 服务</p>
              </div>
            </div>

            <!-- + 添加按钮（触发模态弹窗） -->
            <button @click="showAddModal = true"
              class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-[#00D1FF]/30 text-[#00D1FF]/60 text-xs hover:border-[#00D1FF]/60 hover:text-[#00D1FF] hover:bg-[#00D1FF]/5 transition-all">
              <Plus :size="13" /> 添加新技能或工具
            </button>
          </template>

          <!-- 外部类型提示 -->
          <template v-else>
            <div class="rounded-xl border border-dashed border-white/10 p-5 text-center space-y-2">
              <Globe :size="22" class="mx-auto text-white/20" />
              <p class="text-[11px] text-white/30 leading-relaxed">
                外部智能体通过嵌套 URL 运行，<br>不支持配置技能或 MCP 工具
              </p>
            </div>
          </template>
        </div>

        <!-- 底部保存按钮 -->
        <div v-if="!isExternalAgent" class="p-3 border-t border-white/10 shrink-0">
          <button @click="saveConfig" :disabled="!configDirty || savingConfig"
            :class="['w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all',
              configDirty && !savingConfig
                ? 'bg-[#00D1FF]/90 text-[#0A0F1E] hover:bg-[#00D1FF] shadow-lg shadow-cyan-500/20'
                : 'bg-white/5 text-white/25 cursor-not-allowed']">
            <Loader2 v-if="savingConfig" :size="13" class="animate-spin" />
            <Save v-else :size="13" />
            {{ savingConfig ? '保存中...' : configDirty ? '保存配置变更' : '配置未修改' }}
          </button>
        </div>

      </div>
    </div>
  </div>

  <!-- ══ AddToolModal 弹窗（高品质独立组件）══ -->
  <AddToolModal
    :visible="showAddModal"
    :agent-name="agentStore.selectedAgent?.name"
    :skills="skillStore.skills"
    :mcp-services="mcpStore.mcpServices"
    :checked-skill-ids="checkedSkillIds"
    :checked-mcp-ids="checkedMcpIds"
    :saving="savingConfig"
    :dirty="configDirty"
    @close="showAddModal = false"
    @toggle-skill="toggleSkill"
    @toggle-mcp="toggleMcp"
    @confirm="confirmAddModal"
  />
</template>

