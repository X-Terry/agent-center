<script setup lang="ts">
/** 模型连接管理表格（完整增删改查） */
import { ref, onMounted } from 'vue'
import { Cpu, Plus, Pencil, Trash2 } from 'lucide-vue-next'
import { useModelStore } from '@/stores/model'
import ModelFormModal from './ModelFormModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const modelStore = useModelStore()

const showModal = ref(false)
const editingModel = ref<any>(null)
const deleteTarget = ref<any>(null)
const saving = ref(false)

onMounted(() => modelStore.fetchModels())

function openCreate() {
  editingModel.value = null
  showModal.value = true
}
function openEdit(model: any) {
  editingModel.value = { ...model }
  showModal.value = true
}
async function handleSave(data: any) {
  saving.value = true
  try {
    if (editingModel.value?.id) {
      await modelStore.editModel(editingModel.value.id, data)
    } else {
      await modelStore.addModel(data)
    }
    showModal.value = false   // 保存成功后关闭弹窗
    editingModel.value = null
  } catch (err: any) {
    console.error('[ModelManagement] 保存失败:', err?.response?.data?.message || err?.message)
  } finally {
    saving.value = false
  }
}
async function handleDelete() {
  if (!deleteTarget.value) return
  await modelStore.removeModel(deleteTarget.value.id)
  deleteTarget.value = null
}
</script>

<template>
  <div class="glass-panel p-6 rounded-2xl border border-white/10">
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-lg font-bold text-[#10B981] flex items-center gap-2">
        <Cpu :size="18" /> 模型连接管理
        <span class="text-xs font-normal text-white/30 ml-1">({{ modelStore.models.length }})</span>
      </h4>
      <button
        @click="openCreate"
        class="flex items-center gap-1 px-3 py-1.5 bg-[#10B981]/20 text-[#10B981] rounded-lg hover:bg-[#10B981]/30 transition-all text-xs font-bold"
      >
        <Plus :size="14" /> 新增模型
      </button>
    </div>

    <div v-if="modelStore.loading" class="text-center py-8 text-white/30 text-sm">加载中...</div>
    <div v-else-if="!modelStore.models.length" class="text-center py-8 text-white/30 text-sm">暂无模型连接，点击「新增模型」配置第一个</div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-white/10 text-white/40">
            <th class="pb-3 font-medium">名称</th>
            <th class="pb-3 font-medium">协议</th>
            <th class="pb-3 font-medium">Base URL</th>
            <th class="pb-3 font-medium text-right">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/5">
          <tr v-for="model in modelStore.models" :key="model.id" class="hover:bg-white/5 transition-colors">
            <td class="py-3 font-medium">{{ model.name }}</td>
            <td class="py-3"><span class="px-2 py-1 bg-white/5 rounded-md text-xs">{{ model.protocol }}</span></td>
            <td class="py-3 text-white/60 truncate max-w-xs">{{ model.baseUrl }}</td>
            <td class="py-3 text-right flex items-center justify-end gap-2">
              <button @click="openEdit(model)" class="p-1.5 text-[#00D1FF] hover:bg-[#00D1FF]/10 rounded-lg transition-all">
                <Pencil :size="14" />
              </button>
              <button @click="deleteTarget = model" class="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                <Trash2 :size="14" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <ModelFormModal
    :visible="showModal"
    :editing="!!editingModel"
    :initial-data="editingModel"
    :saving="saving"
    @close="showModal = false"
    @save="handleSave"
  />
  <ConfirmDialog
    :visible="!!deleteTarget"
    title="删除模型连接"
    :message="`确定删除「${deleteTarget?.name}」吗？`"
    @confirm="handleDelete"
    @cancel="deleteTarget = null"
  />
</template>
