<script setup lang="ts">
/**
 * 智能体广场页面 - 含新建智能体功能和列表展示
 */
import { ref, onMounted, computed } from 'vue'
import { LayoutGrid, List, Plus, Bot, Pencil, Trash2, ExternalLink } from 'lucide-vue-next'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useRouter } from 'vue-router'
import SearchBar from '@/components/common/SearchBar.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import { useAgentStore } from '@/stores/agent'
import AgentFormModal from '@/components/plaza/CreateAgentModal.vue'

const viewMode = ref<'grid' | 'list'>('grid')
const searchQuery = ref('')
const agentStore = useAgentStore()
const showModal = ref(false)
const editingAgent = ref<any>(null)
const deleteTarget = ref<any>(null)
const saving = ref(false)

onMounted(() => agentStore.fetchAgents())

const router = useRouter()

const filteredAgents = computed(() => {
  const q = searchQuery.value.toLowerCase()
  if (!q) return agentStore.agents
  return agentStore.agents.filter(a =>
    a.name.toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q)
  )
})

function openCreate() {
  editingAgent.value = null
  showModal.value = true
}
function openEdit(agent: any) {
  editingAgent.value = { ...agent }
  showModal.value = true
}
async function handleSave(data: any) {
  saving.value = true
  try {
    if (editingAgent.value?.id) {
      await agentStore.editAgent(editingAgent.value.id, data)
    } else {
      await agentStore.addAgent(data)
    }
    showModal.value = false
  } finally {
    saving.value = false
  }
}
async function handleDelete() {
  if (!deleteTarget.value) return
  await agentStore.removeAgent(deleteTarget.value.id)
  deleteTarget.value = null
}

function selectAndChat(agent: any) {
  agentStore.selectAgent(agent)
  router.push('/studio')
}

const domainLabel: Record<string, string> = { business: '业务', finance: '金融', financial: '财务' }
const domainColor: Record<string, string> = { business: '#00D1FF', finance: '#F59E0B', financial: '#10B981' }
</script>

<template>
  <div class="space-y-8">
    <!-- 搜索栏 -->
    <div class="flex flex-col items-center justify-center space-y-6 py-4">
      <SearchBar v-model="searchQuery" placeholder="搜索智能体名称或描述..." />
    </div>

    <!-- 标题栏 -->
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-2xl font-bold flex items-center gap-3">
          <LayoutGrid :size="24" class="text-[#00D1FF]" />
          智能体广场
          <span class="text-sm font-normal text-white/30">({{ filteredAgents.length }})</span>
        </h3>
        <p class="text-sm text-white/40 mt-1">探索并使用预置的行业专家智能体，提升业务效率</p>
      </div>
      <div class="flex items-center gap-4">
        <!-- 视图切换 -->
        <div class="flex bg-white/5 p-1 rounded-xl border border-white/10">
          <button @click="viewMode = 'grid'" :class="['p-2 rounded-lg transition-all', viewMode === 'grid' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white']">
            <LayoutGrid :size="18" />
          </button>
          <button @click="viewMode = 'list'" :class="['p-2 rounded-lg transition-all', viewMode === 'list' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white']">
            <List :size="18" />
          </button>
        </div>
        <!-- 新建按钮 -->
        <button
          @click="openCreate"
          class="flex items-center gap-2 px-4 py-2 bg-[#00D1FF] text-[#0A0F1E] font-bold rounded-xl hover:bg-[#00B8E6] transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus :size="18" /> 新建智能体
        </button>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="agentStore.loading" class="text-center py-16 text-white/30">加载中...</div>

    <!-- 空状态 -->
    <div v-else-if="!filteredAgents.length" class="text-center py-16">
      <Bot :size="48" class="text-white/10 mx-auto mb-4" />
      <p class="text-white/40">暂无智能体，点击「新建智能体」创建第一个</p>
    </div>

    <!-- 网格视图 -->
    <div v-else-if="viewMode === 'grid'" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
      <div
        v-for="agent in filteredAgents"
        :key="agent.id"
        class="glass-card p-5 rounded-2xl cursor-pointer group"
        @click="selectAndChat(agent)"
      >
        <div class="flex items-start justify-between mb-3">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl flex items-center justify-center bg-white/5 border border-white/10">
              <IconRenderer :name="agent.icon || 'Bot'" :size="22" :style="{ color: domainColor[agent.domain] || '#00D1FF' }" />
            </div>
            <div>
              <p class="font-bold text-sm">{{ agent.name }}</p>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
                {{ domainLabel[agent.domain] || agent.domain }}
              </span>
            </div>
          </div>
          <!-- 操作按钮 -->
          <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-all" @click.stop>
            <button @click="openEdit(agent)" class="p-1.5 text-[#00D1FF] hover:bg-[#00D1FF]/10 rounded-lg transition-all">
              <Pencil :size="13" />
            </button>
            <button @click="deleteTarget = agent" class="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
              <Trash2 :size="13" />
            </button>
          </div>
        </div>
        <p class="text-xs text-white/50 line-clamp-2 mb-3">{{ agent.description || '暂无描述' }}</p>
        <div class="flex items-center justify-between text-[10px] text-white/30">
          <span>{{ agent.skills?.length || 0 }} 个技能</span>
          <span v-if="agent.externalUrl">
            <ExternalLink :size="12" />
          </span>
        </div>
      </div>
    </div>

    <!-- 列表视图 -->
    <div v-else class="space-y-3">
      <div
        v-for="agent in filteredAgents"
        :key="agent.id"
        class="glass-card p-4 rounded-xl flex items-center gap-4 cursor-pointer group"
        @click="selectAndChat(agent)"
      >
        <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-white/5 border border-white/10 shrink-0">
          <IconRenderer :name="agent.icon || 'Bot'" :size="20" :style="{ color: domainColor[agent.domain] || '#00D1FF' }" />
        </div>
        <div class="flex-1 min-w-0">
          <p class="font-bold text-sm">{{ agent.name }}</p>
          <p class="text-xs text-white/40 truncate">{{ agent.description }}</p>
        </div>
        <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40 shrink-0">
          {{ domainLabel[agent.domain] || agent.domain }}
        </span>
        <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-all" @click.stop>
          <button @click="openEdit(agent)" class="p-1.5 text-[#00D1FF] hover:bg-[#00D1FF]/10 rounded-lg"><Pencil :size="13" /></button>
          <button @click="deleteTarget = agent" class="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg"><Trash2 :size="13" /></button>
        </div>
      </div>
    </div>
  </div>

  <!-- 新建/编辑弹窗 -->
  <AgentFormModal
    :visible="showModal"
    :editing="!!editingAgent"
    :initial-data="editingAgent"
    :saving="saving"
    @close="showModal = false"
    @save="handleSave"
  />

  <!-- 删除确认 -->
  <ConfirmDialog
    :visible="!!deleteTarget"
    title="删除智能体"
    :message="`确定删除智能体「${deleteTarget?.name}」吗？此操作不可恢复。`"
    @confirm="handleDelete"
    @cancel="deleteTarget = null"
  />
</template>
