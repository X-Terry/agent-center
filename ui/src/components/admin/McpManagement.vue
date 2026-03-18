<script setup lang="ts">
/** MCP 服务管理表格（完整增删改查） */
import { ref, onMounted } from 'vue'
import { Globe, Plus, Pencil, Trash2 } from 'lucide-vue-next'
import { useMcpStore } from '@/stores/mcp'
import McpFormModal from './McpFormModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const mcpStore = useMcpStore()

const showModal = ref(false)
const editingMcp = ref<any>(null)
const deleteTarget = ref<any>(null)
const saving = ref(false)

onMounted(() => mcpStore.fetchMcpServices())

function openCreate() {
  editingMcp.value = null
  showModal.value = true
}
function openEdit(mcp: any) {
  editingMcp.value = { ...mcp }
  showModal.value = true
}
async function handleSave(data: any) {
  saving.value = true
  try {
    if (editingMcp.value?.id) {
      await mcpStore.editMcpService(editingMcp.value.id, data)
    } else {
      await mcpStore.addMcpService(data)
    }
    showModal.value = false
    editingMcp.value = null
  } catch (err: any) {
    console.error('[McpManagement] 保存失败:', err?.response?.data?.message || err?.message)
  } finally {
    saving.value = false
  }
}
async function handleDelete() {
  if (!deleteTarget.value) return
  await mcpStore.removeMcpService(deleteTarget.value.id)
  deleteTarget.value = null
}
</script>

<template>
  <div class="glass-panel p-6 rounded-2xl border border-white/10">
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-lg font-bold text-[#8B5CF6] flex items-center gap-2">
        <Globe :size="18" /> MCP 服务管理
        <span class="text-xs font-normal text-white/30 ml-1">({{ mcpStore.mcpServices.length }})</span>
      </h4>
      <button
        @click="openCreate"
        class="flex items-center gap-1 px-3 py-1.5 bg-[#8B5CF6]/20 text-[#8B5CF6] rounded-lg hover:bg-[#8B5CF6]/30 transition-all text-xs font-bold"
      >
        <Plus :size="14" /> 新增服务
      </button>
    </div>

    <div v-if="mcpStore.loading" class="text-center py-8 text-white/30 text-sm">加载中...</div>
    <div v-else-if="!mcpStore.mcpServices.length" class="text-center py-8 text-white/30 text-sm">暂无 MCP 服务，点击「新增服务」创建第一个</div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-white/10 text-white/40">
            <th class="pb-3 font-medium">名称</th>
            <th class="pb-3 font-medium">连接类型</th>
            <th class="pb-3 font-medium">状态</th>
            <th class="pb-3 font-medium text-right">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/5">
          <tr v-for="mcp in mcpStore.mcpServices" :key="mcp.id" class="hover:bg-white/5 transition-colors">
            <td class="py-3 font-medium">{{ mcp.name }}</td>
            <td class="py-3"><span class="px-2 py-1 bg-white/5 rounded-md text-xs">{{ mcp.connectionType }}</span></td>
            <td class="py-3">
              <span :class="['px-2 py-1 rounded-md text-xs', mcp.status === 'online' ? 'bg-[#10B981]/20 text-[#10B981]' : 'bg-red-500/20 text-red-400']">
                {{ mcp.status === 'online' ? '在线' : '离线' }}
              </span>
            </td>
            <td class="py-3 text-right flex items-center justify-end gap-2">
              <button @click="openEdit(mcp)" class="p-1.5 text-[#00D1FF] hover:bg-[#00D1FF]/10 rounded-lg transition-all">
                <Pencil :size="14" />
              </button>
              <button @click="deleteTarget = mcp" class="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                <Trash2 :size="14" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <McpFormModal
    :visible="showModal"
    :editing="!!editingMcp"
    :initial-data="editingMcp"
    :saving="saving"
    @close="showModal = false"
    @save="handleSave"
  />
  <ConfirmDialog
    :visible="!!deleteTarget"
    title="删除 MCP 服务"
    :message="`确定删除服务「${deleteTarget?.name}」吗？`"
    @confirm="handleDelete"
    @cancel="deleteTarget = null"
  />
</template>
